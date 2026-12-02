using System.Security.Claims;
using DailyChallenges.Repositories.Contracts;

namespace DailyChallenges.Services;

/// <summary>
/// An access token is honoured only while it agrees with the user row: the user still exists, its tv claim
/// equals TokenVersion (so a password reset, a detected refresh-token theft or a deletion ends every session
/// at once, not when the access token expires) and its Admin role claim matches IsAdmin.
/// Costs one primary-key lookup of two columns per authenticated request.
/// </summary>
public sealed class AccessTokenValidator(ISessionRepository sessions)
{
    public async Task<bool> IsCurrentAsync(ClaimsPrincipal principal, CancellationToken ct)
    {
        if (!TryReadSession(principal, out var userId, out var tokenVersion)) return false;

        var state = await sessions.GetSessionStateAsync(userId, ct);
        return state is not null
            && state.TokenVersion == tokenVersion
            && state.IsAdmin == principal.IsInRole(AuthRoles.Admin);
    }

    private static bool TryReadSession(ClaimsPrincipal principal, out int userId, out int tokenVersion)
    {
        tokenVersion = 0;
        return int.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out userId)
            && int.TryParse(principal.FindFirstValue(TokenClaims.TokenVersion), out tokenVersion);
    }
}
