using System.Diagnostics.CodeAnalysis;
using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class LoginService(IUserRepository users, SessionIssuer sessions, FailedLoginLimiter failedLogins) : ILoginService
{
    private const string InvalidCredentialsMessage = "Invalid credentials";
    private const string LockedOutMessage = "Too many failed logins for this account. Please wait a few minutes and try again.";
    private const string TimingDummyPassword = "dummy-password-for-timing";

    /// <summary>
    /// Verified against when the username doesn't exist: same BCrypt cost as a real check, so the
    /// response time doesn't reveal unknown usernames.
    /// </summary>
    private static readonly Lazy<string> UnknownUserPasswordHash = new(() => BCrypt.Net.BCrypt.HashPassword(TimingDummyPassword));

    /// <summary>
    /// Username lookups are case-insensitive (NOCASE column). A username with too many recent failures is
    /// refused (429) before any password check; see <see cref="FailedLoginLimiter"/>.
    /// </summary>
    public async Task<AuthResultDto> LoginAsync(string username, string password, HttpResponse response, CancellationToken ct)
    {
        var name = CredentialRules.NormalizeUsername(username);
        if (failedLogins.IsLockedOut(name)) throw new TooManyRequestsException(LockedOutMessage);

        var user = await users.GetByUsernameAsync(name, ct);
        if (!IsPasswordCorrect(user, password))
        {
            failedLogins.RecordFailure(name);
            throw new AuthenticationFailedException(InvalidCredentialsMessage);
        }

        return sessions.Issue(user, response);
    }

    /// <summary>An unknown user costs the same BCrypt work as a wrong password.</summary>
    private static bool IsPasswordCorrect([NotNullWhen(true)] User? user, string? password)
    {
        var isCorrect = BCrypt.Net.BCrypt.Verify(password ?? string.Empty, user?.PasswordHash ?? UnknownUserPasswordHash.Value);
        return user is not null && isCorrect;
    }
}
