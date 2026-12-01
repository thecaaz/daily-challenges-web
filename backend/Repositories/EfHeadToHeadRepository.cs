using DailyChallenges.Data;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.Repositories;

public sealed class EfHeadToHeadRepository(AppDbContext db) : IHeadToHeadRepository
{
    /// <inheritdoc />
    /// <remarks>The "other user played too" check runs in SQL, so one-sided days never leave the database.</remarks>
    public async Task<List<HeadToHeadSubmissionRow>> GetSharedScoringDaySubmissionsAsync(int userId, int opponentId, CancellationToken ct)
    {
        int[] pairIds = [userId, opponentId];
        var rankedByPair = RankedSubmissionsOf(pairIds);

        return await rankedByPair
            .Where(s => rankedByPair.Any(other =>
                other.UserId != s.UserId && other.GameId == s.GameId && other.ScoringDay == s.ScoringDay))
            .Select(s => new HeadToHeadSubmissionRow(s.GameId, s.UserId!.Value, s.ScoreValue, s.ScoringDay, s.CreatedAt))
            .ToListAsync(ct);
    }

    private IQueryable<Submission> RankedSubmissionsOf(int[] userIds) =>
        db.Submissions.Where(s => s.UserId.HasValue && userIds.Contains(s.UserId.Value) && s.ScoreValue.HasValue);
}
