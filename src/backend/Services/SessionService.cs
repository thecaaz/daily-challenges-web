using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class SessionService(
    IUserRepository users,
    RefreshTokenCookie cookie,
    RefreshTokenReader reader,
    RefreshTokenRevocations revocations,
    SessionIssuer sessions,
    SessionRefreshLimiter refreshLimit,
    ILogger<SessionService> logger) : ISessionService
{
    private const string TooManyRefreshesMessage = "Too many session refreshes. Please try again in a minute.";

    /// <summary>
    /// Rotation: the presented token is consumed; a replayed (stolen or old) token is rejected. A user over the
    /// refresh limit gets 429 before the token is consumed, so the client can retry with the same cookie. Revoked
    /// tokens are turned away before they count towards that limit, so replaying a logged-out token can't use up
    /// the owner's budget.
    /// </summary>
    public async Task<AuthResultDto?> RefreshAsync(HttpRequest request, HttpResponse response, CancellationToken ct)
    {
        var token = ReadPresentedToken(request);
        if (token == null) return null;

        var user = await users.GetByIdAsync(token.UserId, ct);
        if (user == null) return null;
        if (IsFromOlderTokenVersion(token, user)) return null;
        if (await revocations.IsRevokedAsync(token, ct)) return await RejectReuseAsync(token);
        if (!refreshLimit.TryStartRefresh(user.Id)) throw new TooManyRequestsException(TooManyRefreshesMessage);

        if (!await revocations.TryRevokeAsync(token, RevokedRefreshTokenReason.Rotated, ct))
            return await RejectReuseAsync(token);

        return sessions.Issue(user, response);
    }

    private async Task<AuthResultDto?> RejectReuseAsync(RefreshTokenClaims token)
    {
        await revocations.HandleReuseAsync(token);
        return null;
    }

    /// <summary>
    /// Only a request that carries the refresh cookie gets it deleted. The cookie is SameSite=Strict, so a logout
    /// posted from another site (a cross-site form) arrives without it and changes nothing; otherwise any page could
    /// log the user out. The known-device cookie stays: it is bound to TokenVersion and has its own attempt budget,
    /// and deleting it would remove the lockout protection exactly when the user next logs in.
    /// </summary>
    public async Task LogoutAsync(HttpRequest request, HttpResponse response, CancellationToken ct)
    {
        if (!cookie.TryRead(request, out var refreshToken)) return;

        var token = reader.Read(refreshToken);
        if (token != null)
            await revocations.TryRevokeAsync(token, RevokedRefreshTokenReason.Logout, ct);

        cookie.Delete(response);
    }

    private RefreshTokenClaims? ReadPresentedToken(HttpRequest request) =>
        cookie.TryRead(request, out var refreshToken) ? reader.Read(refreshToken) : null;

    /// <summary>A password reset (or delete) bumps TokenVersion, which ends every older session.</summary>
    private bool IsFromOlderTokenVersion(RefreshTokenClaims token, User user)
    {
        if (user.TokenVersion == token.TokenVersion) return false;

        logger.LogInformation("Refresh rejected for user {UserId}: token version {TokenVersion} is outdated", token.UserId, token.TokenVersion);
        return true;
    }
}
