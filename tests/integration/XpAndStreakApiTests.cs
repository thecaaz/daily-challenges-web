using System.Net;
using System.Net.Http.Json;
using DailyChallenges.DTOs;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;
using Microsoft.EntityFrameworkCore;
using static DailyChallenges.IntegrationTests.Infrastructure.HttpResponseJson;

namespace DailyChallenges.IntegrationTests;

/// <summary>Admin XP adjustments, the dashboard's "XP earned today" and the effective streak (B6, B9). Clock: 2026-06-15 10:00 UTC.</summary>
public class XpAndStreakApiTests : IClassFixture<FixedClockApiFactory>
{
    private static readonly DateTime Today = FixedClockApiFactory.Now.Date;
    private readonly FixedClockApiFactory _factory;

    public XpAndStreakApiTests(FixedClockApiFactory factory) => _factory = factory;

    private async Task<User> SeedUserAsync(string name, long totalXp = 0, int streak = 0, DateTime? lastSubmissionAt = null)
    {
        var user = new User { Username = name, PasswordHash = "x", TotalXp = totalXp, Level = 1, Streak = streak, LastSubmissionAt = lastSubmissionAt };
        await _factory.WithDbAsync(async db => { db.Users.Add(user); await db.SaveChangesAsync(); });
        return user;
    }

    // ── Admin adjustments ────────────────────────────────────────────────────

    [Fact]
    public async Task Admin_adjustment_clamps_at_zero_and_records_the_applied_delta()
    {
        var user = await SeedUserAsync("adjust-clamp", totalXp: 30);
        var admin = _factory.CreateAuthenticatedClient(user.Id + 1000, "admin", isAdmin: true);

        var dto = await ReadSuccessJsonAsync(await admin.PostAsJsonAsync($"/api/admin/users/{user.Id}/xp", new { delta = -100, reason = "cheating" }));
        Assert.Equal(0, dto.GetProperty("totalXp").GetInt64());

        XpEvent ev = null!;
        await _factory.WithDbAsync(async db => ev = await db.XpEvents.AsNoTracking().SingleAsync(e => e.UserId == user.Id));
        Assert.Equal("admin_adjustment", ev.EventType);
        Assert.Equal(-30, ev.Amount);
        Assert.Contains("requested=-100", ev.Details);
    }

    [Fact]
    public async Task Admin_adjustment_updates_level_and_checks_level_achievements()
    {
        var user = await SeedUserAsync("adjust-level");
        var admin = _factory.CreateAuthenticatedClient(user.Id + 1000, "admin", isAdmin: true);

        var dto = await ReadSuccessJsonAsync(await admin.PostAsJsonAsync($"/api/admin/users/{user.Id}/xp", new { delta = 2000, reason = "event prize" }));
        Assert.Equal(5, dto.GetProperty("level").GetInt32());

        List<string> unlocked = null!;
        await _factory.WithDbAsync(async db => unlocked = await db.UserAchievements.Where(a => a.UserId == user.Id).Select(a => a.AchievementId).ToListAsync());
        Assert.Contains("level_5", unlocked);
    }

    /// <summary>
    /// Each adjustment reads TotalXp and writes it back. Postgres runs the transactions in parallel, so the user row is
    /// locked first: concurrent adjustments wait for each other instead of overwriting each other.
    /// </summary>
    [Fact]
    public async Task Concurrent_adjustments_of_one_user_all_count()
    {
        var user = await SeedUserAsync("adjust-concurrent");
        var admin = _factory.CreateAuthenticatedClient(user.Id + 1000, "admin", isAdmin: true);

        var responses = await Task.WhenAll(Enumerable.Range(0, 20).Select(_ =>
            admin.PostAsJsonAsync($"/api/admin/users/{user.Id}/xp", new { delta = 10, reason = "concurrent" })));

        Assert.All(responses, response => Assert.Equal(HttpStatusCode.OK, response.StatusCode));
        var totalXp = await _factory.QueryDbAsync(db => db.Users.Where(u => u.Id == user.Id).Select(u => u.TotalXp).SingleAsync());
        Assert.Equal(200, totalXp);
    }

    [Fact]
    public async Task Admin_adjustment_for_unknown_user_returns_404()
    {
        var admin = _factory.CreateAuthenticatedClient(999_999, "admin", isAdmin: true);
        var res = await admin.PostAsJsonAsync("/api/admin/users/999998/xp", new { delta = 10, reason = "x" });
        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
    }

    // ── Dashboard: XP earned today ───────────────────────────────────────────

    /// <summary>At 10:00 UTC game A (reset 00:00) is on Today, game B (reset 11:00) still on Today-1.</summary>
    [Fact]
    public async Task Xp_earned_today_uses_each_games_own_scoring_day_and_counts_day_wins()
    {
        var user = await SeedUserAsync("xp-today");
        await _factory.WithDbAsync(async db =>
        {
            var a = new Game { Name = "XpToday A", ResetTime = TimeSpan.Zero };
            var b = new Game { Name = "XpToday B", ResetTime = TimeSpan.FromHours(11) };
            db.Games.AddRange(a, b);
            await db.SaveChangesAsync();

            var aCurrentDay = new XpEvent { UserId = user.Id, GameId = a.Id, ScoringDay = Today, Amount = 50, EventType = "submission" };
            var aPreviousDay = new XpEvent { UserId = user.Id, GameId = a.Id, ScoringDay = Today.AddDays(-1), Amount = 40, EventType = "submission" };
            var bCurrentDay = new XpEvent { UserId = user.Id, GameId = b.Id, ScoringDay = Today.AddDays(-1), Amount = 30, EventType = "submission" };
            var bCurrentDayWin = new XpEvent { UserId = user.Id, GameId = b.Id, ScoringDay = Today.AddDays(-1), Amount = 100, EventType = "day_win" };
            var bNextDay = new XpEvent { UserId = user.Id, GameId = b.Id, ScoringDay = Today, Amount = 20, EventType = "submission" };
            var adjustmentWithoutGame = new XpEvent { UserId = user.Id, Amount = 500, EventType = "admin_adjustment" };
            db.XpEvents.AddRange(aCurrentDay, aPreviousDay, bCurrentDay, bCurrentDayWin, bNextDay, adjustmentWithoutGame);
            await db.SaveChangesAsync();
        });

        var dashboard = await ReadSuccessJsonAsync(await _factory.CreateAuthenticatedClient(user.Id, user.Username).GetAsync("/api/dashboard"));

        Assert.Equal(50 + 30 + 100, dashboard.GetProperty("xpEarnedToday").GetInt32());
    }

    // ── Effective streak ─────────────────────────────────────────────────────

    private const int StaleStoredStreak = 25;

    private Task<User> SeedUserWithStaleStreakAsync(string name) =>
        SeedUserAsync(name, streak: StaleStoredStreak, lastSubmissionAt: Today.AddDays(-2).AddHours(23));

    [Fact]
    public async Task Streak_reads_zero_after_a_gap()
    {
        var stale = await SeedUserWithStaleStreakAsync("streak-stale");

        var staleMe = await ReadSuccessJsonAsync(await _factory.CreateAuthenticatedClient(stale.Id, stale.Username).GetAsync("/api/auth/me"));
        var staleProfile = await ReadSuccessJsonAsync(await _factory.CreateClient().GetAsync($"/api/users/{stale.Id}/profile"));

        Assert.Equal(0, staleMe.GetProperty("streak").GetInt32());
        Assert.Equal(0, staleProfile.GetProperty("streak").GetInt32());
    }

    [Fact]
    public async Task Streak_stays_while_alive()
    {
        var alive = await SeedUserAsync("streak-alive", streak: 4, lastSubmissionAt: Today.AddDays(-1).AddHours(7));

        var aliveMe = await ReadSuccessJsonAsync(await _factory.CreateAuthenticatedClient(alive.Id, alive.Username).GetAsync("/api/auth/me"));

        Assert.Equal(4, aliveMe.GetProperty("streak").GetInt32());
    }

    /// <summary>The stored value stays, so the streak restarts properly on the next submission.</summary>
    [Fact]
    public async Task Reading_a_stale_streak_leaves_the_stored_value_untouched()
    {
        var stale = await SeedUserWithStaleStreakAsync("streak-stale-stored");

        await ReadSuccessJsonAsync(await _factory.CreateAuthenticatedClient(stale.Id, stale.Username).GetAsync("/api/auth/me"));

        await _factory.WithDbAsync(async db => Assert.Equal(StaleStoredStreak, (await db.Users.AsNoTracking().SingleAsync(u => u.Id == stale.Id)).Streak));
    }
}
