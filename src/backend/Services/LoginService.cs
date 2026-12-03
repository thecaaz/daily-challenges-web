using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class LoginService(
    IUserRepository users,
    SessionIssuer sessions,
    LoginAttemptLimiter attempts,
    KnownDeviceCookie knownDevices,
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
    /// <see cref="LoginAttemptLimiter"/> is refused (429) before any password check. A successful login marks the
    /// browser as a known device of the user.
    /// </summary>
    public async Task<AuthResultDto> LoginAsync(string username, string password, HttpResponse response, CancellationToken ct)
    {
        var name = CredentialRules.NormalizeUsername(username);
        var user = await users.GetByUsernameAsync(name, ct);
        if (!TryStartAttempt(name, user, response.HttpContext))
            throw new TooManyRequestsException(TooManyAttemptsMessage);

        var isCorrect = await passwords.VerifyAsync(password ?? string.Empty, user?.PasswordHash ?? UnknownUserPasswordHash.Value, ct);
        if (user is null || !isCorrect) throw new AuthenticationFailedException(InvalidCredentialsMessage);

        knownDevices.Write(response, user);
        return sessions.Issue(user, response);
    }

    private bool TryStartAttempt(string name, User? user, HttpContext context)
    {
        var client = context.Connection.RemoteIpAddress;
        var deviceId = user is null ? null : knownDevices.DeviceIdFor(context.Request, user);
        return deviceId is null
            ? attempts.TryStartAttempt(name, client)
            : attempts.TryStartAttemptFromKnownDevice(name, client, deviceId);
    }
}
