using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Ranking;

namespace DailyChallenges.Services;

/// <summary>
/// Turns both users' submissions into meetings. The rows come from
/// <see cref="IHeadToHeadRepository.GetSharedScoringDaySubmissionsAsync"/>, so every game and scoring day in
/// them is a meeting. A user's score for a day is their best submission by the game's ranking strategy, as on
/// the league leaderboard (the database allows only one per user per game per day anyway). There are no ties:
/// equal scores go to the earlier submission, as for the day winner.
/// </summary>
internal static class HeadToHeadMeetingFinder
{
    /// <returns>The meetings oldest first; rows of games missing from <paramref name="gamesById"/> are ignored.</returns>
    public static List<HeadToHeadMeeting> FindMeetings(
        IEnumerable<HeadToHeadSubmissionRow> sharedDayRows, IReadOnlyDictionary<int, Game> gamesById, int userId)
    {
        return sharedDayRows
            .Where(row => gamesById.ContainsKey(row.GameId))
            .GroupBy(row => (row.GameId, Day: row.ScoringDay.Date))
            .Select(gameDay => ToMeeting(gamesById[gameDay.Key.GameId], gameDay.Key.Day, gameDay.ToList(), userId))
            .OrderBy(meeting => meeting.ScoringDay)
            .ThenBy(meeting => meeting.CompletedAt)
            .ToList();
    }

    private static HeadToHeadMeeting ToMeeting(Game game, DateTime scoringDay, List<HeadToHeadSubmissionRow> dayRows, int userId)
    {
        var strategy = RankingStrategyFactory.GetStrategy(game.RankingMode);
        var bestPerUser = dayRows
            .GroupBy(row => row.UserId)
            .Select(userRows => strategy.OrderBestFirst(userRows).First())
            .ToList();

        var completedAt = bestPerUser.Max(row => row.CreatedAt);
        return new HeadToHeadMeeting(game, scoringDay, OutcomeFor(userId, bestPerUser, strategy), completedAt);
    }

    private static HeadToHeadOutcome OutcomeFor(int userId, List<HeadToHeadSubmissionRow> bothScores, IRankingStrategy strategy)
    {
        var winner = strategy.OrderBestFirst(bothScores).First();
        return winner.UserId == userId ? HeadToHeadOutcome.Win : HeadToHeadOutcome.Loss;
    }
}
