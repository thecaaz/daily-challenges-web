using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services;
using Microsoft.Extensions.Options;
using DailyChallenges.TestUtilities;
using Moq;

namespace DailyChallenges.Tests;

public class XpServiceTests
{
    // ── Test helpers ──────────────────────────────────────────────────────────

    private static readonly DateTime Day1 = new(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime Day2 = Day1.AddDays(1);
    private static readonly DateTime Day3 = Day1.AddDays(2);
    private static readonly DateTime Day10 = Day1.AddDays(9);

    private record Sut(
        XpService Service,
        Mock<IUserRepository> UserRepo,
        Mock<ISubmissionRepository> SubRepo,
        Mock<IXpEventRepository> XpEventRepo,
        XpConfig Config
    );

    /// <summary><paramref name="now"/> is the wall-clock time of the submission; streaks are based on it (defaults to Day1).</summary>
    private static Sut Build(Action<XpConfig>? configure = null, DateTime? now = null)
    {
        var cfg = new XpConfig();
        configure?.Invoke(cfg);

        var userRepo = new Mock<IUserRepository>();
        var subRepo = new Mock<ISubmissionRepository>();
        var xpEventRepo = new Mock<IXpEventRepository>();
        var levels = new LevelCalculator(cfg.LevelBase, cfg.LevelExponent);

        xpEventRepo
            .Setup(r => r.AddAsync(It.IsAny<XpEvent>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((XpEvent e, CancellationToken _) => e);

        var svc = new XpService(
            userRepo.Object, subRepo.Object, xpEventRepo.Object,
            levels, Options.Create(cfg),
            new FixedTimeProvider(now ?? Day1));

        return new Sut(svc, userRepo, subRepo, xpEventRepo, cfg);
    }

    private static User NewUser(int id = 1, int totalXp = 0, int streak = 0, DateTime? lastSubmission = null) =>
        new() { Id = id, Username = "user", TotalXp = totalXp, Level = 1, Streak = streak, LastSubmissionAt = lastSubmission };

    private static Submission NewSub(int id, int userId, int gameId = 1) =>
        new() { Id = id, UserId = userId, GameId = gameId, Score = "1", CreatedAt = DateTime.UtcNow };

    // ── AwardForSubmissionAsync ───────────────────────────────────────────────

    [Fact]
    public async Task AwardForSubmission_UserNotFound_Returns0()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);

        var result = await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);
        Assert.Equal(0, result);
    }

    [Fact]
    public async Task AwardForSubmission_FirstSubmission_AwardsBaseXp()
    {
        var sut = Build();
        var user = NewUser();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        var result = await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);

        Assert.Equal(sut.Config.BaseXpPerSubmission, result);
    }

    [Fact]
    public async Task AwardForSubmission_FirstSubmission_SetsStreak1()
    {
        var sut = Build();
        var user = NewUser();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);

        Assert.Equal(1, user.Streak);
    }

    [Fact]
    public async Task AwardForSubmission_SameScoringDay_StreakUnchanged()
    {
        var sut = Build();
        var user = NewUser(streak: 3, lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);

        Assert.Equal(3, user.Streak);
    }

    [Fact]
    public async Task AwardForSubmission_ConsecutiveDay_IncrementsStreak()
    {
        var sut = Build(now: Day2);
        var user = NewUser(streak: 2, lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day2, CancellationToken.None);

        Assert.Equal(3, user.Streak);
    }

    [Fact]
    public async Task AwardForSubmission_TwoDaysAfterLastSubmission_ResetsStreakTo1()
    {
        var sut = Build(now: Day3);
        var user = NewUser(streak: 5, lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day3, CancellationToken.None);

        Assert.Equal(1, user.Streak);
    }

    [Fact]
    public async Task AwardForSubmission_Streak2_AppliesOneDayBonus()
    {
        var sut = Build(now: Day2);
        var user = NewUser(streak: 1, lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        var result = await sut.Service.AwardForSubmissionAsync(1, 1, Day2, CancellationToken.None);

        const int baseXp = 50;
        const double oneStreakDayBonus = 0.01;
        int expected = (int)Math.Round(baseXp * (1 + oneStreakDayBonus));
        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task AwardForSubmission_StreakBonus_CappedAtMaxStreakBonus()
    {
        var sut = Build(now: Day2);
        const int streakWhoseBonusEqualsTheCap = 31;
        var user = NewUser(streak: streakWhoseBonusEqualsTheCap, lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        var result = await sut.Service.AwardForSubmissionAsync(1, 1, Day2, CancellationToken.None);

        int maxXp = (int)Math.Round(50 * (1 + 0.30));
        Assert.Equal(maxXp, result);
    }

    [Fact]
    public async Task AwardForSubmission_StreakBeyondCap_StillCapped()
    {
        var sut = Build(now: Day2);
        var user = NewUser(streak: 100, lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        var result = await sut.Service.AwardForSubmissionAsync(1, 1, Day2, CancellationToken.None);

        int maxXp = (int)Math.Round(50 * (1 + 0.30));
        Assert.Equal(maxXp, result);
    }

    [Fact]
    public async Task AwardForSubmission_UpdatesUserTotalXp()
    {
        var sut = Build();
        var user = NewUser(totalXp: 200);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        var awarded = await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);

        Assert.Equal(200 + awarded, user.TotalXp);
    }

    [Fact]
    public async Task AwardForSubmission_WritesXpEventWithCorrectType()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewUser());
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        XpEvent? captured = null;
        sut.XpEventRepo
            .Setup(r => r.AddAsync(It.IsAny<XpEvent>(), It.IsAny<CancellationToken>()))
            .Callback<XpEvent, CancellationToken>((e, _) => captured = e)
            .ReturnsAsync((XpEvent e, CancellationToken _) => e);

        await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);

        Assert.NotNull(captured);
        Assert.Equal("submission", captured!.EventType);
        Assert.Equal(1, captured.UserId);
        Assert.Equal(1, captured.SubmissionId);
    }

    [Fact]
    public async Task AwardForSubmission_StampsSubmissionXpAwarded()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewUser());
        var sub = NewSub(1, 1);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(sub);

        var awarded = await sut.Service.AwardForSubmissionAsync(1, 1, Day1, CancellationToken.None);

        Assert.Equal(awarded, sub.XpAwarded);
    }

    [Fact]
    public async Task AwardForSubmission_StoresFullTimestampInLastSubmissionAt()
    {
        var now = Day2.AddHours(17).AddMinutes(42);
        var sut = Build(now: now);
        var user = NewUser(lastSubmission: Day1);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day2, CancellationToken.None);

        Assert.Equal(now, user.LastSubmissionAt);
    }

    /// <summary>LastSubmissionAt holds a time of day; the streak compares dates only.</summary>
    [Fact]
    public async Task AwardForSubmission_SameDayWithTimestamp_StreakUnchanged()
    {
        var sut = Build(now: Day2.AddHours(23));
        var user = NewUser(streak: 4, lastSubmission: Day2.AddHours(1));
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day2, CancellationToken.None);

        Assert.Equal(4, user.Streak);
    }

    [Fact]
    public async Task AwardForSubmission_NextDayLateTimestamp_IncrementsStreak()
    {
        var sut = Build(now: Day3.AddHours(0.5));
        var user = NewUser(streak: 4, lastSubmission: Day2.AddHours(23.5));
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.SubRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewSub(1, 1));

        await sut.Service.AwardForSubmissionAsync(1, 1, Day3, CancellationToken.None);

        Assert.Equal(5, user.Streak);
    }

    // ── AdjustXpAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task AdjustXp_UserNotFound_ThrowsNotFoundException()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(99, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            sut.Service.AdjustXpAsync(new XpAdjustment(99, 100, "test", AdminUserId: null), CancellationToken.None));
    }

    [Fact]
    public async Task AdjustXp_PositiveDelta_IncreasesTotalXp()
    {
        var sut = Build();
        var user = NewUser(totalXp: 100);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);

        await sut.Service.AdjustXpAsync(new XpAdjustment(1, 50, "bonus", AdminUserId: null), CancellationToken.None);

        Assert.Equal(150, user.TotalXp);
    }

    [Fact]
    public async Task AdjustXp_NegativeDelta_DecreasesTotalXp()
    {
        var sut = Build();
        var user = NewUser(totalXp: 100);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);

        await sut.Service.AdjustXpAsync(new XpAdjustment(1, -30, "penalty", AdminUserId: null), CancellationToken.None);

        Assert.Equal(70, user.TotalXp);
    }

    [Fact]
    public async Task AdjustXp_NegativeDeltaExceedsXp_ClampsToZero()
    {
        var sut = Build();
        var user = NewUser(totalXp: 10);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);

        await sut.Service.AdjustXpAsync(new XpAdjustment(1, -1000, "penalty", AdminUserId: null), CancellationToken.None);

        Assert.Equal(0, user.TotalXp);
    }

    [Fact]
    public async Task AdjustXp_Clamped_RecordsAppliedDeltaAndRequestedInDetails()
    {
        var sut = Build();
        var user = NewUser(totalXp: 10);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);

        XpEvent? captured = null;
        sut.XpEventRepo
            .Setup(r => r.AddAsync(It.IsAny<XpEvent>(), It.IsAny<CancellationToken>()))
            .Callback<XpEvent, CancellationToken>((e, _) => captured = e)
            .ReturnsAsync((XpEvent e, CancellationToken _) => e);

        var applied = await sut.Service.AdjustXpAsync(new XpAdjustment(1, -1000, "penalty", AdminUserId: 2), CancellationToken.None);

        Assert.Equal(-10, applied);
        Assert.NotNull(captured);
        Assert.Equal(-10, captured!.Amount);
        Assert.Contains("requested=-1000", captured.Details);
    }

    [Fact]
    public async Task AdjustXp_WritesAdminAdjustmentEvent()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewUser(totalXp: 100));

        XpEvent? captured = null;
        sut.XpEventRepo
            .Setup(r => r.AddAsync(It.IsAny<XpEvent>(), It.IsAny<CancellationToken>()))
            .Callback<XpEvent, CancellationToken>((e, _) => captured = e)
            .ReturnsAsync((XpEvent e, CancellationToken _) => e);

        await sut.Service.AdjustXpAsync(new XpAdjustment(1, 50, "reward", AdminUserId: 2), CancellationToken.None);

        Assert.NotNull(captured);
        Assert.Equal("admin_adjustment", captured!.EventType);
        Assert.Contains("admin=2", captured.Details);
    }

    // ── AwardForDayWinAsync ───────────────────────────────────────────────────

    [Fact]
    public async Task AwardForDayWin_UserNotFound_Returns0()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);

        var result = await sut.Service.AwardForDayWinAsync(1, 1, Day1, CancellationToken.None);
        Assert.Equal(0, result);
    }

    [Fact]
    public async Task AwardForDayWin_AwardsWinXp()
    {
        var sut = Build();
        var user = NewUser(totalXp: 0);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);

        var result = await sut.Service.AwardForDayWinAsync(1, 1, Day1, CancellationToken.None);

        Assert.Equal(sut.Config.WinXp, result);
        Assert.Equal(sut.Config.WinXp, user.TotalXp);
    }

    [Fact]
    public async Task AwardForDayWin_WritesDayWinXpEvent()
    {
        var sut = Build();
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(NewUser());

        XpEvent? captured = null;
        sut.XpEventRepo
            .Setup(r => r.AddAsync(It.IsAny<XpEvent>(), It.IsAny<CancellationToken>()))
            .Callback<XpEvent, CancellationToken>((e, _) => captured = e)
            .ReturnsAsync((XpEvent e, CancellationToken _) => e);

        await sut.Service.AwardForDayWinAsync(1, 5, Day1, CancellationToken.None);

        Assert.NotNull(captured);
        Assert.Equal("day_win", captured!.EventType);
        Assert.Equal(5, captured.GameId);
        Assert.Equal(Day1.Date, captured.ScoringDay);
    }

    [Fact]
    public async Task AwardForDayWin_AlreadyAwarded_Returns0AndChangesNothing()
    {
        var sut = Build();
        var user = NewUser(totalXp: 100);
        sut.UserRepo.Setup(r => r.GetByIdForUpdateAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        sut.XpEventRepo.Setup(r => r.HasDayWinAsync(1, 5, Day1.Date, It.IsAny<CancellationToken>())).ReturnsAsync(true);

        var result = await sut.Service.AwardForDayWinAsync(1, 5, Day1, CancellationToken.None);

        Assert.Equal(0, result);
        Assert.Equal(100, user.TotalXp);
        sut.XpEventRepo.Verify(r => r.AddAsync(It.IsAny<XpEvent>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
