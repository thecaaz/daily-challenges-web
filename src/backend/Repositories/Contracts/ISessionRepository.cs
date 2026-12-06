using DailyChallenges.Models;

namespace DailyChallenges.Repositories.Contracts;

/// <summary>The parts of a user row an access token must still agree with.</summary>
public sealed record SessionState(int TokenVersion, bool IsAdmin);

/// <summary>Persistence for refresh-token sessions: the revocation list and the per-user TokenVersion.</summary>
public interface ISessionRepository
{
    /// <summary>
    /// Inserts the revocation unless its jti is already revoked (INSERT OR IGNORE, atomic).
    /// Returns true when this call inserted it.
    /// </summary>
    Task<bool> TryRevokeAsync(RevokedRefreshToken revocation, CancellationToken ct);

    /// <summary>The revocation of <paramref name="jti"/>, or null when it was never revoked (or was purged).</summary>
    Task<RevokedRefreshToken?> GetRevocationAsync(string jti, CancellationToken ct);

    /// <summary>
    /// Increments the user's TokenVersion, which invalidates every token issued before, but only while it
    /// still equals <paramref name="tokenVersion"/>, so concurrent callers bump it once. True when bumped.
    /// </summary>
    Task<bool> EndAllSessionsAsync(int userId, int tokenVersion, CancellationToken ct);

    /// <summary>The user's current TokenVersion and admin flag, or null when the user does not exist.</summary>
    Task<SessionState?> GetSessionStateAsync(int userId, CancellationToken ct);

    /// <summary>
    /// Deletes revocations whose token expired before <paramref name="nowUtc"/> (an expired token can't be
    /// replayed any more). Returns the number of rows deleted.
    /// </summary>
    Task<int> DeleteExpiredRevocationsAsync(DateTime nowUtc, CancellationToken ct);
}
