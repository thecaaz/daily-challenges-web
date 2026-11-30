using System.Net;
using System.Text.Json;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;
using static DailyChallenges.IntegrationTests.Infrastructure.HttpResponseJson;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// GET /api/users/{id}/head-to-head/{opponentId} over HTTP. Clock: 2026-06-15 10:00 UTC (reset 00:00 UTC, so
/// today is the current scoring day). Seeded meetings, from the user's point of view: two days ago a win on
/// equal scores, because the user submitted first (highest game), yesterday a win (highest game) and then a loss (lowest game), today a win (highest game).
/// </summary>
public class HeadToHeadApiTests : IClassFixture<FixedClockApiFactory>
{
    private static readonly DateTime Today = FixedClockApiFactory.Now.Date;
    private static readonly DateTime Yesterday = Today.AddDays(-1);
    private static readonly DateTime TwoDaysAgo = Today.AddDays(-2);
    private const int UnknownUserId = 999_999;

    private readonly FixedClockApiFactory _factory;

    public HeadToHeadApiTests(FixedClockApiFactory factory) => _factory = factory;

    private sealed record Seed(User Player, User Opponent, User Bystander, Game Highest, Game Lowest);

    private async Task<Seed> SeedAsync(string prefix)
    {
        var seed = new Seed(
            new User { Username = $"{prefix}-player", PasswordHash = "x" },
            new User { Username = $"{prefix}-opponent", PasswordHash = "x" },
            new User { Username = $"{prefix}-bystander", PasswordHash = "x" },
            new Game { Name = $"{prefix}-highest", ResetTime = TimeSpan.Zero, RankingMode = RankingMode.Highest },
            new Game { Name = $"{prefix}-lowest", ResetTime = TimeSpan.Zero, RankingMode = RankingMode.Lowest });

        await _factory.WithDbAsync(async db =>
        {
            db.Users.AddRange(seed.Player, seed.Opponent, seed.Bystander);
            db.Games.AddRange(seed.Highest, seed.Lowest);
            await db.SaveChangesAsync();

            db.Submissions.AddRange(
                Submission(seed.Highest, seed.Player, 70, TwoDaysAgo.AddHours(8)),
                Submission(seed.Highest, seed.Opponent, 70, TwoDaysAgo.AddHours(9)),
                Submission(seed.Highest, seed.Player, 90, Yesterday.AddHours(8)),
                Submission(seed.Highest, seed.Opponent, 80, Yesterday.AddHours(9)),
                Submission(seed.Highest, null, 999, Yesterday.AddHours(10)),
                Submission(seed.Lowest, seed.Player, 5, Yesterday.AddHours(11)),
                Submission(seed.Lowest, seed.Opponent, 3, Yesterday.AddHours(12)),
                Submission(seed.Lowest, seed.Player, null, TwoDaysAgo.AddHours(8)),
                Submission(seed.Lowest, seed.Opponent, 4, TwoDaysAgo.AddHours(9)),
                Submission(seed.Highest, seed.Player, 100, Today.AddHours(8)),
                Submission(seed.Highest, seed.Opponent, 50, Today.AddHours(9)));
            await db.SaveChangesAsync();
        });
        return seed;
    }

    private static Submission Submission(Game game, User? user, double? value, DateTime createdAt) => new()
    {
        GameId = game.Id,
        UserId = user?.Id,
        Username = user?.Username ?? "anon",
        Score = value?.ToString() ?? "n/a",
        ScoreValue = value,
        CreatedAt = createdAt,
        ScoringDay = createdAt.Date,
    };

    private HttpClient As(User user, bool isAdmin = false) => _factory.CreateAuthenticatedClient(user.Id, user.Username, isAdmin);

    private static string HeadToHeadUrl(int userId, int opponentId) => $"/api/users/{userId}/head-to-head/{opponentId}";

    private static (int Wins, int Losses, int Meetings) Tally(JsonElement record) => (
        record.GetProperty("wins").GetInt32(),
        record.GetProperty("losses").GetInt32(),
        record.GetProperty("meetings").GetInt32());

    private static (int WinnerUserId, int Length) Run(JsonElement owner) => (
        owner.GetProperty("currentRun").GetProperty("winnerUserId").GetInt32(),
        owner.GetProperty("currentRun").GetProperty("length").GetInt32());

    [Fact]
    public async Task Player_who_submitted_today_sees_every_meeting_including_today()
    {
        var seed = await SeedAsync("h2h-player");

        var result = await ReadSuccessJsonAsync(await As(seed.Player).GetAsync(HeadToHeadUrl(seed.Player.Id, seed.Opponent.Id)));

        Assert.Equal(seed.Player.Username, result.GetProperty("username").GetString());
        Assert.Equal(seed.Opponent.Username, result.GetProperty("opponentUsername").GetString());
        Assert.Equal((3, 1, 4), Tally(result.GetProperty("record")));
        Assert.Equal((seed.Player.Id, 1), Run(result));
        Assert.Equal(Today.ToString("yyyy-MM-dd"), result.GetProperty("lastMeetingDay").GetString());
    }

    [Fact]
    public async Task Games_are_listed_with_their_own_record_most_meetings_first()
    {
        var seed = await SeedAsync("h2h-games");

        var result = await ReadSuccessJsonAsync(await As(seed.Player).GetAsync(HeadToHeadUrl(seed.Player.Id, seed.Opponent.Id)));

        var games = result.GetProperty("games").EnumerateArray().ToList();
        Assert.Equal([seed.Highest.Name, seed.Lowest.Name], games.Select(g => g.GetProperty("gameName").GetString()));
        Assert.Equal((3, 0, 3), Tally(games[0].GetProperty("record")));
        Assert.Equal("lowest", games[1].GetProperty("rankingMode").GetString());
        Assert.Equal((0, 1, 1), Tally(games[1].GetProperty("record")));
        Assert.Equal((seed.Opponent.Id, 1), Run(games[1]));
    }

    [Fact]
    public async Task Viewers_who_may_not_see_today_get_the_record_without_todays_meeting()
    {
        var seed = await SeedAsync("h2h-hidden");
        var url = HeadToHeadUrl(seed.Player.Id, seed.Opponent.Id);

        foreach (var client in new[] { _factory.CreateClient(), As(seed.Bystander) })
        {
            var result = await ReadSuccessJsonAsync(await client.GetAsync(url));

            Assert.Equal((2, 1, 3), Tally(result.GetProperty("record")));
            Assert.Equal((seed.Opponent.Id, 1), Run(result));
            Assert.Equal(Yesterday.ToString("yyyy-MM-dd"), result.GetProperty("lastMeetingDay").GetString());
        }
    }

    [Fact]
    public async Task Admins_see_todays_meeting()
    {
        var seed = await SeedAsync("h2h-admin");

        var result = await ReadSuccessJsonAsync(
            await As(seed.Bystander, isAdmin: true).GetAsync(HeadToHeadUrl(seed.Player.Id, seed.Opponent.Id)));

        Assert.Equal(4, result.GetProperty("record").GetProperty("meetings").GetInt32());
    }

    [Fact]
    public async Task Record_from_the_opponents_side_is_mirrored()
    {
        var seed = await SeedAsync("h2h-mirror");

        var result = await ReadSuccessJsonAsync(await As(seed.Opponent).GetAsync(HeadToHeadUrl(seed.Opponent.Id, seed.Player.Id)));

        Assert.Equal((1, 3, 4), Tally(result.GetProperty("record")));
        Assert.Equal((seed.Player.Id, 1), Run(result));
    }

    [Fact]
    public async Task Users_who_never_met_get_an_empty_record()
    {
        var seed = await SeedAsync("h2h-none");

        var result = await ReadSuccessJsonAsync(await As(seed.Player).GetAsync(HeadToHeadUrl(seed.Player.Id, seed.Bystander.Id)));

        Assert.Equal((0, 0, 0), Tally(result.GetProperty("record")));
        Assert.Empty(result.GetProperty("games").EnumerateArray());
        Assert.False(result.TryGetProperty("currentRun", out _));
        Assert.False(result.TryGetProperty("lastMeetingDay", out _));
    }

    [Fact]
    public async Task Comparing_a_user_with_themselves_is_a_bad_request()
    {
        var seed = await SeedAsync("h2h-self");

        var response = await As(seed.Player).GetAsync(HeadToHeadUrl(seed.Player.Id, seed.Player.Id));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Unknown_users_are_not_found()
    {
        var seed = await SeedAsync("h2h-unknown");
        var client = As(seed.Player);

        var unknownUser = await client.GetAsync(HeadToHeadUrl(UnknownUserId, seed.Opponent.Id));
        var unknownOpponent = await client.GetAsync(HeadToHeadUrl(seed.Player.Id, UnknownUserId));

        Assert.Equal(HttpStatusCode.NotFound, unknownUser.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, unknownOpponent.StatusCode);
    }
}
