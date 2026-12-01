using DailyChallenges.DTOs;
using DailyChallenges.Models;

namespace DailyChallenges.Services;

/// <summary>
/// Sums meetings up into records and runs. A run is the number of latest meetings in a row that the same
/// user won.
/// </summary>
internal static class HeadToHeadSummaryCalculator
{
    /// <param name="meetingsOldestFirst">The meetings the viewer may see, oldest first.</param>
    public static HeadToHeadDto Summarize(User user, User opponent, IReadOnlyList<HeadToHeadMeeting> meetingsOldestFirst) => new()
    {
        UserId = user.Id,
        Username = user.Username,
        OpponentId = opponent.Id,
        OpponentUsername = opponent.Username,
        Record = RecordOf(meetingsOldestFirst),
        CurrentRun = CurrentRunOf(meetingsOldestFirst, user, opponent),
        LastMeetingDay = meetingsOldestFirst.Count > 0 ? DayOf(meetingsOldestFirst[^1]) : null,
        Games = meetingsOldestFirst
            .GroupBy(meeting => meeting.Game.Id)
            .Select(gameMeetings => GameRecordOf(gameMeetings.ToList(), user, opponent))
            .OrderByDescending(game => game.Record.Meetings)
            .ThenBy(game => game.GameName, StringComparer.OrdinalIgnoreCase)
            .ToList()
    };

    private static HeadToHeadGameDto GameRecordOf(List<HeadToHeadMeeting> gameMeetingsOldestFirst, User user, User opponent)
    {
        var game = gameMeetingsOldestFirst[0].Game;
        return new HeadToHeadGameDto
        {
            GameId = game.Id,
            GameName = game.Name,
            RankingMode = game.RankingMode.ToString().ToLowerInvariant(),
            Record = RecordOf(gameMeetingsOldestFirst),
            CurrentRun = CurrentRunOf(gameMeetingsOldestFirst, user, opponent),
            LastMeetingDay = DayOf(gameMeetingsOldestFirst[^1])
        };
    }

    private static HeadToHeadRecordDto RecordOf(IReadOnlyCollection<HeadToHeadMeeting> meetings) => new()
    {
        Wins = meetings.Count(meeting => meeting.Outcome == HeadToHeadOutcome.Win),
        Losses = meetings.Count(meeting => meeting.Outcome == HeadToHeadOutcome.Loss),
        Meetings = meetings.Count
    };

    /// <returns>Null without meetings.</returns>
    private static HeadToHeadRunDto? CurrentRunOf(IReadOnlyList<HeadToHeadMeeting> meetingsOldestFirst, User user, User opponent)
    {
        if (meetingsOldestFirst.Count == 0) return null;

        var latestOutcome = meetingsOldestFirst[^1].Outcome;
        var winner = latestOutcome == HeadToHeadOutcome.Win ? user : opponent;
        var length = meetingsOldestFirst.Reverse().TakeWhile(meeting => meeting.Outcome == latestOutcome).Count();
        return new HeadToHeadRunDto { WinnerUserId = winner.Id, WinnerUsername = winner.Username, Length = length };
    }

    private static string DayOf(HeadToHeadMeeting meeting) => ScoringDayCalculator.FormatScoringDay(meeting.ScoringDay);
}
