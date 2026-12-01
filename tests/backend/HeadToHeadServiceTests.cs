using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services;
using DailyChallenges.Services.Contracts;
using Moq;
using static DailyChallenges.Tests.TestEntities;

namespace DailyChallenges.Tests;

public class HeadToHeadServiceTests
{
    private const int UserId = 1;
    private const int OpponentId = 2;
    private const int UnknownUserId = 404;
    private const int HighestGameId = 10;
    private const int LowestGameId = 20;
    private const int UnknownGameId = 30;
    private static readonly DateTime Day1 = new(2026, 6, 1);
    private static readonly DateTime Day2 = Day1.AddDays(1);
    private static readonly DateTime Day3 = Day1.AddDays(2);
    private static readonly DateTime Day4 = Day1.AddDays(3);
    private static readonly HeadToHeadPair Pair = new(UserId, OpponentId);

    private static readonly Game HighestGame = new() { Id = HighestGameId, Name = "Higher Wins", RankingMode = RankingMode.Highest };
    private static readonly Game LowestGame = new() { Id = LowestGameId, Name = "Lower Wins", RankingMode = RankingMode.Lowest };

    private sealed record Sut(HeadToHeadService Service, Mock<IScoreVisibilityService> Visibility);

    private static Sut Build(params HeadToHeadSubmissionRow[] rows)
    {
        var users = new Mock<IUserProfileRepository>();
        users.Setup(r => r.GetByIdAsync(UserId, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(UserId, "alex"));
        users.Setup(r => r.GetByIdAsync(OpponentId, It.IsAny<CancellationToken>())).ReturnsAsync(MakeUser(OpponentId, "blair"));

        var headToHead = new Mock<IHeadToHeadRepository>();
        headToHead.Setup(r => r.GetSharedScoringDaySubmissionsAsync(UserId, OpponentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(rows.ToList());

        var games = new Mock<IGameRepository>();
        games.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>())).ReturnsAsync([HighestGame, LowestGame]);

        var visibility = new Mock<IScoreVisibilityService>();
        visibility.Setup(v => v.CanSeeDayAsync(It.IsAny<ScoreViewer>(), It.IsAny<Game>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        return new Sut(new HeadToHeadService(users.Object, headToHead.Object, games.Object, visibility.Object), visibility);
    }

    private static HeadToHeadSubmissionRow Score(int userId, int gameId, DateTime day, double value, int hour = 8) =>
        new(gameId, userId, value, day, day.AddHours(hour));

    private static HeadToHeadSubmissionRow[] Meeting(int gameId, DateTime day, double userValue, double opponentValue) =>
        [Score(UserId, gameId, day, userValue), Score(OpponentId, gameId, day, opponentValue, hour: 9)];

    private static Task<HeadToHeadDto> GetAsync(Sut sut) => sut.Service.GetHeadToHeadAsync(Pair, viewer: null, CancellationToken.None);

    private static (int Wins, int Losses, int Meetings) Tally(HeadToHeadRecordDto record) =>
        (record.Wins, record.Losses, record.Meetings);

    [Fact]
    public async Task GetHeadToHead_HighestGame_HigherScoreWins()
    {
        var sut = Build([.. Meeting(HighestGameId, Day1, 90, 80), .. Meeting(HighestGameId, Day2, 70, 75)]);

        var result = await GetAsync(sut);

        Assert.Equal((1, 1, 2), Tally(result.Record));
    }

    [Fact]
    public async Task GetHeadToHead_LowestGame_LowerScoreWins()
    {
        var sut = Build([.. Meeting(LowestGameId, Day1, 3, 5), .. Meeting(LowestGameId, Day2, 4, 5), .. Meeting(LowestGameId, Day3, 9, 2)]);

        var result = await GetAsync(sut);

        Assert.Equal((2, 1, 3), Tally(result.Record));
    }

    [Fact]
    public async Task GetHeadToHead_EqualScores_GoToTheEarlierSubmission()
    {
        var sut = Build(
            Score(UserId, HighestGameId, Day1, 50, hour: 8),
            Score(OpponentId, HighestGameId, Day1, 50, hour: 9),
            Score(UserId, LowestGameId, Day1, 12.5, hour: 10),
            Score(OpponentId, LowestGameId, Day1, 12.5, hour: 7));

        var result = await GetAsync(sut);

        var highest = result.Games.Single(game => game.GameId == HighestGameId);
        var lowest = result.Games.Single(game => game.GameId == LowestGameId);
        Assert.Equal((1, 0, 1), Tally(highest.Record));
        Assert.Equal((0, 1, 1), Tally(lowest.Record));
    }

    [Fact]
    public async Task GetHeadToHead_NoSharedScoringDays_ReturnsAnEmptyRecord()
    {
        var sut = Build();

        var result = await GetAsync(sut);

        Assert.Equal((0, 0, 0), Tally(result.Record));
        Assert.Empty(result.Games);
        Assert.Null(result.CurrentRun);
        Assert.Null(result.LastMeetingDay);
    }

    [Fact]
    public async Task GetHeadToHead_SeveralSubmissionsOnADay_ComparesEachUsersBest()
    {
        var sut = Build(
            Score(UserId, HighestGameId, Day1, 5),
            Score(UserId, HighestGameId, Day1, 15, hour: 10),
            Score(OpponentId, HighestGameId, Day1, 10),
            Score(UserId, LowestGameId, Day1, 30),
            Score(UserId, LowestGameId, Day1, 8, hour: 10),
            Score(OpponentId, LowestGameId, Day1, 10));

        var result = await GetAsync(sut);

        Assert.Equal((2, 0, 2), Tally(result.Record));
    }

    [Fact]
    public async Task GetHeadToHead_ConsecutiveLatestWins_FormTheCurrentRun()
    {
        var sut = Build([
            .. Meeting(HighestGameId, Day1, 90, 10),
            .. Meeting(HighestGameId, Day2, 10, 90),
            .. Meeting(HighestGameId, Day3, 10, 90),
            .. Meeting(HighestGameId, Day4, 10, 90)]);

        var result = await GetAsync(sut);

        Assert.NotNull(result.CurrentRun);
        Assert.Equal((OpponentId, "blair", 3), (result.CurrentRun.WinnerUserId, result.CurrentRun.WinnerUsername, result.CurrentRun.Length));
    }

    [Fact]
    public async Task GetHeadToHead_MeetingsOnTheSameDay_AreOrderedByTheLaterSubmission()
    {
        var sut = Build(
            Score(UserId, HighestGameId, Day1, 90, hour: 7),
            Score(OpponentId, HighestGameId, Day1, 10, hour: 20),
            Score(UserId, LowestGameId, Day1, 90, hour: 8),
            Score(OpponentId, LowestGameId, Day1, 10, hour: 9));

        var result = await GetAsync(sut);

        Assert.NotNull(result.CurrentRun);
        Assert.Equal((UserId, 1), (result.CurrentRun.WinnerUserId, result.CurrentRun.Length));
    }

    /// <summary>Lower Wins: one meeting the user won. Higher Wins: three later meetings the opponent won.</summary>
    private static Sut BuildTwoGameHistory() => Build([
        .. Meeting(LowestGameId, Day1, 1, 2),
        .. Meeting(HighestGameId, Day1, 1, 2),
        .. Meeting(HighestGameId, Day2, 1, 2),
        .. Meeting(HighestGameId, Day3, 1, 2)]);

    [Fact]
    public async Task GetHeadToHead_Games_AreSortedByMostMeetingsFirst()
    {
        var sut = BuildTwoGameHistory();

        var result = await GetAsync(sut);

        Assert.Equal([HighestGameId, LowestGameId], result.Games.Select(game => game.GameId));
    }

    [Fact]
    public async Task GetHeadToHead_PerGame_DescribesTheGame()
    {
        var sut = BuildTwoGameHistory();

        var result = await GetAsync(sut);

        Assert.Equal(
            [("Higher Wins", "highest"), ("Lower Wins", "lowest")],
            result.Games.Select(game => (game.GameName, game.RankingMode)));
    }

    [Fact]
    public async Task GetHeadToHead_PerGame_HasItsOwnRecord()
    {
        var sut = BuildTwoGameHistory();

        var result = await GetAsync(sut);

        Assert.Equal([(0, 3, 3), (1, 0, 1)], result.Games.Select(game => Tally(game.Record)));
    }

    [Fact]
    public async Task GetHeadToHead_PerGame_HasItsOwnCurrentRun()
    {
        var sut = BuildTwoGameHistory();

        var result = await GetAsync(sut);

        Assert.Equal(
            [(OpponentId, 3), (UserId, 1)],
            result.Games.Select(game => (game.CurrentRun!.WinnerUserId, game.CurrentRun.Length)));
    }

    [Fact]
    public async Task GetHeadToHead_PerGame_HasItsOwnLastMeetingDay()
    {
        var sut = BuildTwoGameHistory();

        var result = await GetAsync(sut);

        Assert.Equal(["2026-06-03", "2026-06-01"], result.Games.Select(game => game.LastMeetingDay));
    }

    [Fact]
    public async Task GetHeadToHead_RowsOfAnUnknownGame_AreIgnored()
    {
        var sut = Build([.. Meeting(HighestGameId, Day1, 90, 10), .. Meeting(UnknownGameId, Day1, 90, 10)]);

        var result = await GetAsync(sut);

        Assert.Equal((1, 0, 1), Tally(result.Record));
        Assert.Equal(HighestGameId, Assert.Single(result.Games).GameId);
    }

    [Fact]
    public async Task GetHeadToHead_DayTheViewerMayNotSee_IsLeftOut()
    {
        var sut = Build([.. Meeting(HighestGameId, Day1, 90, 10), .. Meeting(HighestGameId, Day2, 10, 90)]);
        sut.Visibility.Setup(v => v.CanSeeDayAsync(It.IsAny<ScoreViewer>(), HighestGame, Day2, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var result = await GetAsync(sut);

        Assert.Equal((1, 0, 1), Tally(result.Record));
        Assert.Equal("2026-06-01", result.LastMeetingDay);
        Assert.Equal(UserId, result.CurrentRun!.WinnerUserId);
    }

    [Fact]
    public async Task GetHeadToHead_SameUserTwice_ThrowsValidation()
    {
        var sut = Build();

        await Assert.ThrowsAsync<ValidationException>(
            () => sut.Service.GetHeadToHeadAsync(new HeadToHeadPair(UserId, UserId), null, CancellationToken.None));
    }

    [Theory]
    [InlineData(UnknownUserId, OpponentId)]
    [InlineData(UserId, UnknownUserId)]
    public async Task GetHeadToHead_UnknownUser_ThrowsNotFound(int userId, int opponentId)
    {
        var sut = Build();

        await Assert.ThrowsAsync<NotFoundException>(
            () => sut.Service.GetHeadToHeadAsync(new HeadToHeadPair(userId, opponentId), null, CancellationToken.None));
    }
}
