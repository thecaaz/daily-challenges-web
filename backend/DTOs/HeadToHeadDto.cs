namespace DailyChallenges.DTOs;

/// <summary>
/// The lifetime record of <see cref="UserId"/> against <see cref="OpponentId"/>, from the user's point of view,
/// over the meetings the viewer may see. Equal scores go to the earlier submission, so there are no ties.
/// <see cref="CurrentRun"/> and <see cref="LastMeetingDay"/> are null without meetings.
/// </summary>
public sealed record HeadToHeadDto
{
    public int UserId { get; init; }
    public string Username { get; init; } = string.Empty;
    public int OpponentId { get; init; }
    public string OpponentUsername { get; init; } = string.Empty;
    public HeadToHeadRecordDto Record { get; init; } = new();
    public HeadToHeadRunDto? CurrentRun { get; init; }
    /// <summary>Scoring day (yyyy-MM-dd) of the latest meeting.</summary>
    public string? LastMeetingDay { get; init; }
    /// <summary>One entry per game with meetings, most meetings first.</summary>
    public List<HeadToHeadGameDto> Games { get; init; } = new();
}

/// <summary>Wins and losses from the user's point of view; <see cref="Meetings"/> is their sum.</summary>
public sealed record HeadToHeadRecordDto
{
    public int Wins { get; init; }
    public int Losses { get; init; }
    public int Meetings { get; init; }
}

/// <summary>Who won the latest <see cref="Length"/> meetings in a row.</summary>
public sealed record HeadToHeadRunDto
{
    public int WinnerUserId { get; init; }
    public string WinnerUsername { get; init; } = string.Empty;
    public int Length { get; init; }
}

/// <summary>The record within one game. <see cref="RankingMode"/> is "highest" or "lowest".</summary>
public sealed record HeadToHeadGameDto
{
    public int GameId { get; init; }
    public string GameName { get; init; } = string.Empty;
    public string RankingMode { get; init; } = string.Empty;
    public HeadToHeadRecordDto Record { get; init; } = new();
    public HeadToHeadRunDto? CurrentRun { get; init; }
    public string LastMeetingDay { get; init; } = string.Empty;
}
