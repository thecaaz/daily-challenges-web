using DailyChallenges.Services.Ranking;

namespace DailyChallenges.Repositories.Contracts;

/// <summary>A ranked submission of one of the two compared users, projected without blobs.</summary>
public sealed record HeadToHeadSubmissionRow(
    int GameId,
    int UserId,
    double? ScoreValue,
    DateTime ScoringDay,
    DateTime CreatedAt) : IRankable;

/// <summary>Read model for comparing two users against each other.</summary>
public interface IHeadToHeadRepository
{
    /// <summary>
    /// The ranked submissions (ScoreValue not null) of both users on every game and scoring day on which the
    /// other user also has a ranked submission. Anonymous submissions are never included.
    /// </summary>
    Task<List<HeadToHeadSubmissionRow>> GetSharedScoringDaySubmissionsAsync(int userId, int opponentId, CancellationToken ct);
}
