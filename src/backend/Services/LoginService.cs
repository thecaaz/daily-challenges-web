using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class LoginService(
    IUserRepository users,
    SessionIssuer sessions,
    LoginAttemptLimiter attempts,
    PasswordHasher passwords) : ILoginService
{
    private const string InvalidCredentialsMessage = "Invalid credentials";
    private const string TooManyAttemptsMessage = "Too many login attempts for this account. Please wait a few minutes and try again.";
    private const string TimingDummyPassword = "dummy-password-for-timing";

    /// <summary>
    /// Verified against when the username doesn't exist: same BCrypt cost as a real check, so the
    /// response time doesn't reveal unknown usernames.
    /// </summary>
    private static readonly Lazy<string> UnknownUserPasswordHash = new(() => BCrypt.Net.BCrypt.HashPassword(TimingDummyPassword));

    /// <summary>
    /// Username lookups are case-insensitive (NOCASE column). An attempt over the limits of
    /// <see cref="LoginAttemptLimiter"/> is refused (429) before any password check.
    /// </summary>
    public async Task<AuthResultDto> LoginAsync(string username, string password, HttpResponse response, CancellationToken ct)
    {
        var name = CredentialRules.NormalizeUsername(username);
        if (!attempts.TryStartAttempt(name, response.HttpContext.Connection.RemoteIpAddress))
            throw new TooManyRequestsException(TooManyAttemptsMessage);

        var user = await users.GetByUsernameAsync(name, ct);
        var isCorrect = await passwords.VerifyAsync(password ?? string.Empty, user?.PasswordHash ?? UnknownUserPasswordHash.Value, ct);
        if (user is null || !isCorrect) throw new AuthenticationFailedException(InvalidCredentialsMessage);

        return sessions.Issue(user, response);
    }
}
