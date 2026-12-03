using DailyChallenges.Exceptions;
using DailyChallenges.Achievements;
using DailyChallenges.DTOs;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services;
using DailyChallenges.Services.Contracts;
using DailyChallenges.TestUtilities;
using Microsoft.Extensions.Options;
using Moq;
using static DailyChallenges.Tests.TestEntities;

namespace DailyChallenges.Tests;

public class FriendServiceTests
{
    // ── Builder ───────────────────────────────────────────────────────────────

    private record Sut(
        FriendRequestService Requests,
        FriendshipService Friendships,
        Mock<IFriendRepository> FriendRepo,
        Mock<IUserProfileRepository> UserRepo,
        Mock<INotificationRepository> NotifRepo,
        Mock<IAchievementService> Achievements
    );

    private static readonly DateTime Now = new(2026, 6, 15, 12, 0, 0, DateTimeKind.Utc);

    private static Sut Build()
    {
        var friends   = new Mock<IFriendRepository>();
        var users     = new Mock<IUserProfileRepository>();
        var notifs    = new Mock<INotificationRepository>();
        var ach       = new Mock<IAchievementService>();
        var levels = new LevelCalculator();

        notifs.Setup(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        notifs.Setup(r => r.GetByUserPagedAsync(It.IsAny<int>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
              .ReturnsAsync((new List<Notification>(), 0, 0));

        var clock = new FixedTimeProvider(Now);
        var requests = new FriendRequestService(friends.Object, users.Object, notifs.Object, ach.Object, clock);
        var friendships = new FriendshipService(friends.Object, levels, clock);
        return new Sut(requests, friendships, friends, users, notifs, ach);
    }

    private static FriendRequest PendingRequest(int id, int senderId, int receiverId) =>
        new() { Id = id, SenderId = senderId, ReceiverId = receiverId, Status = FriendRequestStatus.Pending, CreatedAt = DateTime.UtcNow };

    // ── SendRequestAsync ──────────────────────────────────────────────────────

    [Fact]
    public async Task SendRequest_ToSelf_ThrowsValidationException()
    {
        var sut = Build();
        await Assert.ThrowsAsync<ValidationException>(() =>
            sut.Requests.SendRequestAsync(1, 1, CancellationToken.None));
    }

    [Fact]
    public async Task SendRequest_TargetNotFound_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Requests.SendRequestAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task SendRequest_AlreadyFriends_ThrowsConflictException()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(new FriendRequest
            { Id = 1, SenderId = 1, ReceiverId = 2, Status = FriendRequestStatus.Accepted });

        var ex = await Assert.ThrowsAsync<ConflictException>(() =>
            sut.Requests.SendRequestAsync(1, 2, CancellationToken.None));
        Assert.Contains("already friends", ex.Message);
    }

    [Fact]
    public async Task SendRequest_PendingRequestExists_ThrowsConflictException()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>()))
            .ReturnsAsync(PendingRequest(1, 1, 2));

        var ex = await Assert.ThrowsAsync<ConflictException>(() =>
            sut.Requests.SendRequestAsync(1, 2, CancellationToken.None));
        Assert.Contains("already exists", ex.Message);
    }

    [Fact]
    public async Task SendRequest_ValidNewRequest_CreatesRequestAndReturnsDto()
    {
        var sut = Build();
        var sender = MakeUser(1, "alice");
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(sender);
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);

        var created = PendingRequest(99, 1, 2);
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(created);

        var dto = await sut.Requests.SendRequestAsync(1, 2, CancellationToken.None);

        Assert.Equal(99, dto.Id);
        sut.FriendRepo.Verify(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SendRequest_ValidRequest_SendsNotificationToReceiver()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(PendingRequest(1, 1, 2));

        await sut.Requests.SendRequestAsync(1, 2, CancellationToken.None);

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.Is<List<Notification>>(
            n => n.Any(x => x.UserId == 2 && x.Type == "friend_request")), It.IsAny<CancellationToken>()), Times.Once);
    }

    private static FriendRequest DeclinedRequest(int id, int senderId, int receiverId, DateTime declinedAt) =>
        new() { Id = id, SenderId = senderId, ReceiverId = receiverId, Status = FriendRequestStatus.Declined, CreatedAt = declinedAt.AddDays(-1), UpdatedAt = declinedAt };

    [Fact]
    public async Task SendRequest_DeclinedWithin24h_ThrowsConflictAndDoesNotReopen()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(DeclinedRequest(7, 1, 2, Now.AddHours(-23)));

        await Assert.ThrowsAsync<ConflictException>(() => sut.Requests.SendRequestAsync(1, 2, CancellationToken.None));
        sut.FriendRepo.Verify(r => r.ReopenDeclinedAsync(It.IsAny<int>(), It.IsAny<FriendRequestDirection>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()), Times.Never);
        sut.FriendRepo.Verify(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SendRequest_DeclinedOver24hAgo_ReopensTheSameRow()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(DeclinedRequest(7, 1, 2, Now.AddHours(-25)));
        sut.FriendRepo.Setup(r => r.ReopenDeclinedAsync(7, new FriendRequestDirection(1, 2), Now, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(7, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(7, 1, 2));

        var dto = await sut.Requests.SendRequestAsync(1, 2, CancellationToken.None);

        Assert.Equal(7, dto.Id);
        sut.FriendRepo.Verify(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SendRequest_TheUserWhoDeclined_CanAskRightAway()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        var aliceRequestDeclinedByBobAnHourAgo = DeclinedRequest(7, senderId: 1, receiverId: 2, Now.AddHours(-1));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(2, 1, It.IsAny<CancellationToken>())).ReturnsAsync(aliceRequestDeclinedByBobAnHourAgo);
        sut.FriendRepo.Setup(r => r.ReopenDeclinedAsync(7, new FriendRequestDirection(2, 1), Now, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(7, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(7, 2, 1));

        var dto = await sut.Requests.SendRequestAsync(2, 1, CancellationToken.None);

        Assert.Equal(7, dto.Id);
        sut.FriendRepo.Verify(r => r.ReopenDeclinedAsync(7, new FriendRequestDirection(2, 1), Now, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SendRequest_RecentUnreadNotificationFromSameSender_SkipsNotification()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));
        sut.NotifRepo.Setup(r => r.HasRecentUnreadFromActorAsync(new RecentNotificationQuery(2, "friend_request", 1, Now.AddMinutes(-15)), It.IsAny<CancellationToken>())).ReturnsAsync(true);

        await sut.Requests.SendRequestAsync(1, 2, CancellationToken.None);

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SendRequest_Notification_CarriesActor()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));

        await sut.Requests.SendRequestAsync(1, 2, CancellationToken.None);

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.Is<List<Notification>>(
            n => n.Single().ActorUserId == 1 && n.Single().UserId == 2), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetRelationshipStatus_Declined_ReadsAsNone()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetRelationshipAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(DeclinedRequest(7, 1, 2, Now.AddHours(-1)));

        Assert.Equal("none", await sut.Friendships.GetRelationshipStatusAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task GetRelationshipStatus_NoRow_ReadsAsNone()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetRelationshipAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);

        Assert.Equal("none", await sut.Friendships.GetRelationshipStatusAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task GetRelationshipStatus_Accepted_ReadsAsFriends()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetRelationshipAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(new FriendRequest
            { Id = 1, SenderId = 2, ReceiverId = 1, Status = FriendRequestStatus.Accepted });

        Assert.Equal("friends", await sut.Friendships.GetRelationshipStatusAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task GetRelationshipStatus_Pending_ReadsAsDirection()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetRelationshipAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));
        sut.FriendRepo.Setup(r => r.GetRelationshipAsync(2, 1, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));

        Assert.Equal("pending_sent", await sut.Friendships.GetRelationshipStatusAsync(1, 2, CancellationToken.None));
        Assert.Equal("pending_received", await sut.Friendships.GetRelationshipStatusAsync(2, 1, CancellationToken.None));
    }

    [Fact]
    public async Task SendRequestByUsername_TrimsTheUsername()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByUsernameAsync("bob", It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(5, 1, 2));

        var dto = await sut.Requests.SendRequestByUsernameAsync(1, "  bob ", CancellationToken.None);

        Assert.Equal(5, dto.Id);
        sut.FriendRepo.Verify(r => r.CreateAsync(It.Is<FriendRequest>(fr => fr.SenderId == 1 && fr.ReceiverId == 2 && fr.CreatedAt == Now), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SendRequestByUsername_UnknownUser_ThrowsWithTheGivenName()
    {
        var sut = Build();

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => sut.Requests.SendRequestByUsernameAsync(1, " ghost", CancellationToken.None));

        Assert.Equal("No user found with username ' ghost'.", ex.Message);
    }

    [Fact]
    public async Task SendRequest_DeclinedWithin24h_MessageNamesTheTarget()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(DeclinedRequest(7, 1, 2, Now.AddHours(-1)));

        var ex = await Assert.ThrowsAsync<ConflictException>(() => sut.Requests.SendRequestAsync(1, 2, CancellationToken.None));

        Assert.Equal("bob declined your friend request recently. Try again after 24 hours.", ex.Message);
    }

    [Fact]
    public async Task SendRequest_SenderMissing_ThrowsKeyNotFound()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(5, 1, 2));

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => sut.Requests.SendRequestAsync(1, 2, CancellationToken.None));

        Assert.Equal("Sender not found.", ex.Message);
    }

    [Fact]
    public async Task SendRequest_Notification_HasTheDocumentedContent()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(1, "alice"));
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        sut.FriendRepo.Setup(r => r.CreateAsync(It.IsAny<FriendRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(5, 1, 2));

        await sut.Requests.SendRequestAsync(1, 2, CancellationToken.None);

        sut.NotifRepo.Verify(r => r.HasRecentUnreadFromActorAsync(new RecentNotificationQuery(2, "friend_request", 1, Now.AddMinutes(-15)), It.IsAny<CancellationToken>()), Times.Once);
        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.Is<List<Notification>>(n =>
            n.Single().Message == "alice sent you a friend request."
            && n.Single().Type == "friend_request"
            && n.Single().GameId == null
            && n.Single().ScoringDay == Now.Date
            && n.Single().CreatedAt == Now), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task AnswerRequest_Accept_UnknownReceiverNameReadsAsSomeone()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);

        await sut.Requests.AcceptRequestAsync(1, 2, CancellationToken.None);

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.Is<List<Notification>>(n =>
            n.Single().Message == "Someone accepted your friend request."
            && n.Single().ActorUserId == 2
            && n.Single().ScoringDay == Now.Date), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetFriends_MapsUsersWithLevel()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetFriendsAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new List<User> { MakeUser(2, "bob") });

        var friends = await sut.Friendships.GetFriendsAsync(1, CancellationToken.None);

        var friend = Assert.Single(friends);
        Assert.Equal(2, friend.UserId);
        Assert.Equal("bob", friend.Username);
        Assert.Equal(1, friend.Level);
    }

    [Fact]
    public async Task GetIncomingAndOutgoing_MapRequests()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetIncomingPendingAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(new List<FriendRequest> { PendingRequest(1, 1, 2) });
        sut.FriendRepo.Setup(r => r.GetOutgoingPendingAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new List<FriendRequest> { PendingRequest(1, 1, 2) });

        Assert.Equal("pending", Assert.Single(await sut.Friendships.GetIncomingRequestsAsync(2, CancellationToken.None)).Status);
        Assert.Equal(1, Assert.Single(await sut.Friendships.GetOutgoingRequestsAsync(1, CancellationToken.None)).Id);
    }

    // ── Accept / DeclineRequestAsync ─────────────────────────────────────────────────

    [Fact]
    public async Task AnswerRequest_RequestNotFound_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(99, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Requests.AcceptRequestAsync(99, 2, CancellationToken.None));
    }

    [Fact]
    public async Task AnswerRequest_WrongReceiver_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, senderId: 1, receiverId: 2));
        const int notTheReceiverId = 99;
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Requests.AcceptRequestAsync(1, notTheReceiverId, CancellationToken.None));
    }

    [Fact]
    public async Task AnswerRequest_AlreadyProcessed_ThrowsConflictException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new FriendRequest
            { Id = 1, SenderId = 1, ReceiverId = 2, Status = FriendRequestStatus.Accepted });
        await Assert.ThrowsAsync<ConflictException>(() =>
            sut.Requests.AcceptRequestAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task AnswerRequest_Accept_UpdatesStatusToAccepted()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));

        await sut.Requests.AcceptRequestAsync(1, 2, CancellationToken.None);

        sut.FriendRepo.Verify(r => r.TryAnswerPendingAsync(1, 2, FriendRequestStatus.Accepted, Now, It.IsAny<CancellationToken>()), Times.Once);
    }

    /// <summary>The acceptance is saved with the request's token; the notification after it must not be skipped by an abort.</summary>
    [Fact]
    public async Task AnswerRequest_Accept_NotifiesTheSenderWithoutTheRequestToken()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));
        using var request = new CancellationTokenSource();

        await sut.Requests.AcceptRequestAsync(1, 2, request.Token);

        sut.FriendRepo.Verify(r => r.TryAnswerPendingAsync(1, 2, FriendRequestStatus.Accepted, Now, request.Token), Times.Once);
        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), CancellationToken.None), Times.Once);
    }

    [Fact]
    public async Task AnswerRequest_Accept_TriggersFriendAchievementForBothUsers()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2));

        await sut.Requests.AcceptRequestAsync(1, 2, CancellationToken.None);

        sut.Achievements.Verify(a => a.CheckAndAwardAsync(1, AchievementTrigger.FriendAccepted), Times.Once);
        sut.Achievements.Verify(a => a.CheckAndAwardAsync(2, AchievementTrigger.FriendAccepted), Times.Once);
    }

    [Fact]
    public async Task AnswerRequest_Accept_SendsAcceptedNotificationToSender()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);
        sut.UserRepo.Setup(r => r.GetByIdAsync(2, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(2, "bob"));

        await sut.Requests.AcceptRequestAsync(1, 2, CancellationToken.None);

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.Is<List<Notification>>(
            n => n.Any(x => x.UserId == 1 && x.Type == "friend_request_accepted")), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task AnswerRequest_Decline_KeepsRequestAsDeclined()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);

        await sut.Requests.DeclineRequestAsync(1, 2, CancellationToken.None);

        sut.FriendRepo.Verify(r => r.TryAnswerPendingAsync(1, 2, FriendRequestStatus.Declined, Now, It.IsAny<CancellationToken>()), Times.Once);
        sut.FriendRepo.Verify(r => r.TryDeleteAsync(It.IsAny<int>(), It.IsAny<FriendRequestStatus>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task AnswerRequest_Accept_AnsweredConcurrently_ThrowsConflictWithoutNotifying()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(false);

        await Assert.ThrowsAsync<ConflictException>(() => sut.Requests.AcceptRequestAsync(1, 2, CancellationToken.None));

        sut.NotifRepo.Verify(r => r.CreateBatchAsync(It.IsAny<List<Notification>>(), It.IsAny<CancellationToken>()), Times.Never);
        sut.Achievements.Verify(a => a.CheckAndAwardAsync(It.IsAny<int>(), It.IsAny<AchievementTrigger>()), Times.Never);
    }

    [Fact]
    public async Task AnswerRequest_Decline_NoAchievementCheck()
    {
        var sut = Build();
        var fr = PendingRequest(1, 1, 2);
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(fr);
        sut.FriendRepo.Setup(r => r.TryAnswerPendingAsync(1, 2, It.IsAny<FriendRequestStatus>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);

        await sut.Requests.DeclineRequestAsync(1, 2, CancellationToken.None);

        sut.Achievements.Verify(a => a.CheckAndAwardAsync(It.IsAny<int>(), It.IsAny<AchievementTrigger>()), Times.Never);
    }

    // ── CancelRequestAsync ────────────────────────────────────────────────────

    [Fact]
    public async Task CancelRequest_RequestNotFound_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Requests.CancelRequestAsync(1, 1, CancellationToken.None));
    }

    [Fact]
    public async Task CancelRequest_NotSender_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, senderId: 1, receiverId: 2));
        const int notTheSenderId = 99;
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Requests.CancelRequestAsync(1, notTheSenderId, CancellationToken.None));
    }

    [Fact]
    public async Task CancelRequest_AlreadyAccepted_ThrowsConflictException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new FriendRequest
            { Id = 1, SenderId = 1, ReceiverId = 2, Status = FriendRequestStatus.Accepted });
        await Assert.ThrowsAsync<ConflictException>(() =>
            sut.Requests.CancelRequestAsync(1, 1, CancellationToken.None));
    }

    [Fact]
    public async Task CancelRequest_PendingBySender_DeletesRequest()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));
        sut.FriendRepo.Setup(r => r.TryDeleteAsync(1, FriendRequestStatus.Pending, It.IsAny<CancellationToken>())).ReturnsAsync(true);

        await sut.Requests.CancelRequestAsync(1, 1, CancellationToken.None);

        sut.FriendRepo.Verify(r => r.TryDeleteAsync(1, FriendRequestStatus.Pending, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CancelRequest_AnsweredConcurrently_ThrowsConflict()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));
        sut.FriendRepo.Setup(r => r.TryDeleteAsync(1, FriendRequestStatus.Pending, It.IsAny<CancellationToken>())).ReturnsAsync(false);

        await Assert.ThrowsAsync<ConflictException>(() => sut.Requests.CancelRequestAsync(1, 1, CancellationToken.None));
    }

    // ── RemoveFriendAsync ─────────────────────────────────────────────────────

    [Fact]
    public async Task RemoveFriend_FriendshipNotFound_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync((FriendRequest?)null);
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Friendships.RemoveFriendAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task RemoveFriend_NotAccepted_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(PendingRequest(1, 1, 2));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Friendships.RemoveFriendAsync(1, 2, CancellationToken.None));
    }

    [Fact]
    public async Task RemoveFriend_AcceptedFriendship_Deletes()
    {
        var sut = Build();
        sut.FriendRepo.Setup(r => r.GetExistingAsync(1, 2, It.IsAny<CancellationToken>())).ReturnsAsync(new FriendRequest
            { Id = 5, SenderId = 1, ReceiverId = 2, Status = FriendRequestStatus.Accepted });
        sut.FriendRepo.Setup(r => r.TryDeleteAsync(5, FriendRequestStatus.Accepted, It.IsAny<CancellationToken>())).ReturnsAsync(true);

        await sut.Friendships.RemoveFriendAsync(1, 2, CancellationToken.None);

        sut.FriendRepo.Verify(r => r.TryDeleteAsync(5, FriendRequestStatus.Accepted, It.IsAny<CancellationToken>()), Times.Once);
    }
}
