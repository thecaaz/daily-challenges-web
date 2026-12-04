using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services;
using DailyChallenges.TestUtilities;
using Moq;
using static DailyChallenges.Tests.TestEntities;

namespace DailyChallenges.Tests;

public class LeagueInvitationServiceTests
{
    private record Sut(
        LeagueInvitationService Service,
        Mock<ILeagueRepository> LeagueRepo,
        Mock<ILeagueInvitationRepository> InvitationRepo,
        Mock<IUserProfileRepository> UserRepo,
        Mock<INotificationRepository> NotifRepo,
        Mock<IFriendRepository> FriendRepo
    );

    private static Sut Build()
    {
        var leagueRepo = new Mock<ILeagueRepository>();
        var invitationRepo = new Mock<ILeagueInvitationRepository>();
        var userRepo = new Mock<IUserProfileRepository>();
        var notifRepo = new Mock<INotificationRepository>();
        var friendRepo = new Mock<IFriendRepository>();
        notifRepo.Setup(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        invitationRepo.Setup(r => r.CountPendingInvitationsToAsync(It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PendingInvitationCounts(0, 0));
        var time = new FixedTimeProvider(DateTime.UtcNow);

        var leagueService = new LeagueService(leagueRepo.Object, userRepo.Object, time);
        var svc = new LeagueInvitationService(
            leagueRepo.Object, invitationRepo.Object, userRepo.Object, notifRepo.Object, friendRepo.Object, leagueService, time);
        return new Sut(svc, leagueRepo, invitationRepo, userRepo, notifRepo, friendRepo);
    }

    [Fact]
    public async Task InviteByUsername_ValidUser_CreatesInvitation()
    {
        var sut = Build();
        var league = MakeLeague(1, ownerId: 10);
        var invitee = MakeUser(20, "bob");
        var inviter = MakeUser(10, "owner");
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(league);
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(invitee);
        sut.UserRepo.Setup(r => r.GetByIdAsync(10, It.IsAny<CancellationToken>())).ReturnsAsync(inviter);
        sut.InvitationRepo.Setup(r => r.GetPendingInvitationAsync(1, 20, It.IsAny<CancellationToken>())).ReturnsAsync((LeagueInvitation?)null);
        sut.InvitationRepo.Setup(r => r.CreateInvitationAsync(It.IsAny<LeagueInvitation>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((LeagueInvitation i, CancellationToken _) => { i.Id = 5; return i; });

        var result = await sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None);

        Assert.Equal(5, result.Id);
        Assert.Equal(1, result.LeagueId);
        Assert.Equal(10, result.InviterId);
        Assert.Equal(20, result.InviteeId);
        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task InviteByUsername_RecentlyNotifiedByTheSameInviter_CreatesInvitationWithoutNotifying()
    {
        var sut = Build();
        var league = MakeLeague(1, ownerId: 10);
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(league);
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(20, "bob"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(10, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(10, "owner"));
        sut.InvitationRepo.Setup(r => r.CreateInvitationAsync(It.IsAny<LeagueInvitation>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((LeagueInvitation i, CancellationToken _) => { i.Id = 6; return i; });
        sut.NotifRepo.Setup(r => r.HasRecentUnreadFromActorAsync(
                It.Is<RecentNotificationQuery>(q => q.UserId == 20 && q.ActorUserId == 10 && q.Type == NotificationTypes.LeagueInvite),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var result = await sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None);

        Assert.Equal(6, result.Id);
        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(3, 3)]
    [InlineData(50, 0)]
    public async Task InviteByUsername_InviteeAtAPendingInvitationCap_ThrowsConflictAndCreatesNothing(int total, int fromInviter)
    {
        var sut = Build();
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeLeague(1, ownerId: 10));
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(20, "bob"));
        sut.InvitationRepo.Setup(r => r.CountPendingInvitationsToAsync(20, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PendingInvitationCounts(total, fromInviter));

        await Assert.ThrowsAsync<ConflictException>(() => sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None));

        sut.InvitationRepo.Verify(r => r.CreateInvitationAsync(It.IsAny<LeagueInvitation>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task InviteByUsername_FromAFriend_IsNotBlockedByTheInviteesFullList()
    {
        var sut = Build();
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeLeague(1, ownerId: 10));
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(20, "bob"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(10, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(10, "owner"));
        sut.InvitationRepo.Setup(r => r.CountPendingInvitationsToAsync(20, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PendingInvitationCounts(LeagueInvitationService.MaxPendingInvitationsPerInvitee, 0));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(10, 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new FriendRequest { Id = 1, SenderId = 20, ReceiverId = 10, Status = FriendRequestStatus.Accepted });
        sut.InvitationRepo.Setup(r => r.CreateInvitationAsync(It.IsAny<LeagueInvitation>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((LeagueInvitation i, CancellationToken _) => { i.Id = 7; return i; });

        var result = await sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None);

        Assert.Equal(7, result.Id);
    }

    [Fact]
    public async Task InviteByUsername_AlreadyMember_Throws()
    {
        var sut = Build();
        var league = MakeLeague(1, ownerId: 10);
        league.Members.Add(new LeagueMember { UserId = 20, User = MakeUser(20, "bob") });
        var invitee = MakeUser(20, "bob");
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(league);
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(invitee);

        await Assert.ThrowsAsync<ConflictException>(
            () => sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None));
    }

    [Fact]
    public async Task InviteByUsername_PendingAlreadyExists_Throws()
    {
        var sut = Build();
        var league = MakeLeague(1, ownerId: 10);
        var invitee = MakeUser(20, "bob");
        var existing = new LeagueInvitation { Id = 3, LeagueId = 1, InviteeId = 20, Status = LeagueInvitationStatus.Pending };
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(league);
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(invitee);
        sut.InvitationRepo.Setup(r => r.GetPendingInvitationAsync(1, 20, It.IsAny<CancellationToken>())).ReturnsAsync(existing);

        await Assert.ThrowsAsync<ConflictException>(
            () => sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None));
    }

    [Fact]
    public async Task InviteByUsername_DeclinedWithin24h_Throws()
    {
        var sut = Build();
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeLeague(1, ownerId: 10));
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(20, "bob"));
        sut.InvitationRepo.Setup(r => r.GetLastDeclinedAtAsync(1, 20, It.IsAny<CancellationToken>())).ReturnsAsync(DateTime.UtcNow.AddHours(-23));

        var ex = await Assert.ThrowsAsync<ConflictException>(
            () => sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "bob", CancellationToken.None));

        Assert.Equal("bob declined an invitation to this league recently. Try again after 24 hours.", ex.Message);
        sut.InvitationRepo.Verify(r => r.CreateInvitationAsync(It.IsAny<LeagueInvitation>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task InviteByUsername_InviteSelf_Throws()
    {
        var sut = Build();
        var league = MakeLeague(1, ownerId: 10);
        var self = MakeUser(10, "owner");
        sut.LeagueRepo.Setup(r => r.GetByIdWithMembersAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(league);
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("owner", It.IsAny<CancellationToken>())).ReturnsAsync(self);

        await Assert.ThrowsAsync<ValidationException>(
            () => sut.Service.InviteByUsernameAsync(1, inviterId: 10, username: "owner", CancellationToken.None));
    }

    [Fact]
    public async Task AcceptInvitation_ClaimLost_ThrowsConflict()
    {
        var sut = Build();
        sut.InvitationRepo.Setup(r => r.GetInvitationByIdAsync(5, It.IsAny<CancellationToken>())).ReturnsAsync(new LeagueInvitation
            { Id = 5, LeagueId = 1, InviterId = 10, InviteeId = 20, Status = LeagueInvitationStatus.Pending });
        sut.LeagueRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeLeague(1, ownerId: 10));
        sut.InvitationRepo.Setup(r => r.AcceptInvitationAsync(5, 20, It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(AcceptInvitationResult.NotPending);

        await Assert.ThrowsAsync<ConflictException>(() => sut.Service.AcceptInvitationAsync(5, 20, CancellationToken.None));

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
