using DailyChallenges.Data;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.Repositories;

public sealed class EfSessionRepository(AppDbContext db) : ISessionRepository
{
    /// <summary>Raw SQL skips the model's value converters, so the timestamps are labelled UTC here.</summary>
    public async Task<bool> TryRevokeAsync(RevokedRefreshToken revocation, CancellationToken ct)
    {
        var expiresAt = UtcDateTimeValueConverter.AsUtc(revocation.ExpiresAt);
        DateTime? revokedAt = revocation.RevokedAt is { } at ? UtcDateTimeValueConverter.AsUtc(at) : null;
        var inserted = await db.Database.ExecuteSqlAsync(
            $@"INSERT INTO ""RevokedRefreshTokens"" (""Jti"", ""ExpiresAt"", ""RevokedAt"", ""Reason"")
               VALUES ({revocation.Jti}, {expiresAt}, {revokedAt}, {(int)revocation.Reason})
               ON CONFLICT DO NOTHING", ct);
        return inserted == 1;
    }

    public Task<RevokedRefreshToken?> GetRevocationAsync(string jti, CancellationToken ct) =>
        db.RevokedRefreshTokens.AsNoTracking().FirstOrDefaultAsync(t => t.Jti == jti, ct);

    public async Task<bool> EndAllSessionsAsync(int userId, int tokenVersion, CancellationToken ct)
    {
        var bumped = await db.Users
            .Where(u => u.Id == userId && u.TokenVersion == tokenVersion)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.TokenVersion, u => u.TokenVersion + 1), ct);
        return bumped == 1;
    }

    public Task<int> DeleteExpiredRevocationsAsync(DateTime nowUtc, CancellationToken ct) =>
        db.RevokedRefreshTokens.Where(t => t.ExpiresAt < nowUtc).ExecuteDeleteAsync(ct);
}
