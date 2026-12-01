using DailyChallenges.DTOs;
using System.Security.Claims;

namespace DailyChallenges.Services;

/// <summary>Read paths for submissions. All of them apply the hidden-scores rule of <see cref="IScoreVisibilityService"/>.</summary>
public interface ISubmissionQueryService
{
    /// <summary>
    /// One page of a game's submissions. Without a <see cref="GameSubmissionsPageRequest.ScoringDay"/>, the
    /// current day is left out for callers who have not submitted for it. With the current day, its rows are
    /// listed but masked unless the caller may see them. With a day, scored rows carry their 1-based rank on that day.
    /// </summary>
    Task<SubmissionPageDto> GetByGameAsync(GameSubmissionsPageRequest request, ClaimsPrincipal? user, CancellationToken ct);
    /// <summary>Admin view: every submission of the game, with its stored scoring day.</summary>
    Task<List<SubmissionDto>> GetUnfilteredByGameAsync(int gameId, CancellationToken ct);
    Task<List<string>> GetAvailableDatesAsync(int gameId, CancellationToken ct);
    /// <summary>
    /// Null when there is no screenshot. Current-day screenshots need a valid signature (ForbiddenException
    /// otherwise). A requested thumbnail falls back to the full screenshot when the submission has none.
    /// </summary>
    Task<ScreenshotFile?> GetScreenshotAsync(ScreenshotRequest request, CancellationToken ct);
    /// <summary>Masked when the submission is on the current scoring day and the caller (not the owner) may not see it.</summary>
    Task<SubmissionDto?> GetByIdAsync(int id, ClaimsPrincipal? user, CancellationToken ct);
    Task<bool> HasUserSubmittedForLatestAsync(int gameId, ClaimsPrincipal? user, CancellationToken ct);
    /// <summary>Without a day: the previous scoring day's winner. Null when there is none or the day is hidden.</summary>
    Task<SubmissionDto?> GetWinnerAsync(int gameId, DateTime? scoringDay, ClaimsPrincipal? user, CancellationToken ct);
    Task<TodaySubmittersDto> GetTodaySubmittersAsync(int gameId, CancellationToken ct);
}

/// <summary>A screenshot (or its thumbnail) request with the signature that current-day screenshots need.</summary>
public sealed record ScreenshotRequest(int SubmissionId, long? Exp, string? Sig)
{
    public bool IsThumbnail { get; init; }
}

/// <summary>A screenshot to serve: its content (the receiver disposes it), when it was submitted, and how long a browser may keep it.</summary>
public sealed record ScreenshotFile(Stream Content, string? ContentType, DateTime CreatedAt, ScreenshotCaching Caching);

/// <summary>How long a browser may reuse a served screenshot without asking again.</summary>
public sealed record ScreenshotCaching(TimeSpan MaxAge, bool IsImmutable)
{
    /// <summary>
    /// A past day's screenshot is never replaced. A week bounds how long a screenshot an admin deleted can
    /// linger in the browsers of people who already viewed it.
    /// </summary>
    public static readonly ScreenshotCaching PastDay = new(TimeSpan.FromDays(7), IsImmutable: true);

    /// <summary>A current-day screenshot is reusable only while the signature that granted it is valid.</summary>
    public static ScreenshotCaching WhileSigned(TimeSpan remainingValidity) => new(remainingValidity, IsImmutable: false);
}

/// <summary>One page (1-based) of a game's submissions, optionally restricted to one scoring day.</summary>
public sealed record GameSubmissionsPageRequest(int GameId, DateTime? ScoringDay, int Page, int PageSize);
