using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

/// <summary>
/// A wrong current password is a 400, not a 401, so the client does not mistake it for an expired session.
/// Wrong guesses count towards the same per-username limit as failed logins.
/// </summary>
public sealed class PasswordChangeService(
    IUserRepository users,
    SessionIssuer sessions,
    FailedLoginLimiter failedLogins,
    ILogger<PasswordChangeService> logger) : IPasswordChangeService
{
    private const string WrongCurrentPasswordMessage = "Current password is incorrect";
    private const string LockedOutMessage = "Too many failed attempts for this account. Please wait a few minutes and try again.";
    private const string UnknownUserMessage = "Session expired. Please log in again.";

    public async Task<AuthResultDto> ChangePasswordAsync(PasswordChange change, HttpResponse response, CancellationToken ct)
    {
        CredentialRules.ValidatePassword(change.NewPassword);
        var user = await users.GetByIdAsync(change.UserId, ct) ?? throw new AuthenticationFailedException(UnknownUserMessage);
        RequireCurrentPassword(user, change.CurrentPassword);

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(change.NewPassword);
        user.TokenVersion++;
        await users.UpdateAsync(user, ct);

        logger.LogInformation("User {UserId} changed their password", user.Id);
        return sessions.Issue(user, response);
    }

    private void RequireCurrentPassword(User user, string? currentPassword)
    {
        if (failedLogins.IsLockedOut(user.Username)) throw new TooManyRequestsException(LockedOutMessage);
        if (BCrypt.Net.BCrypt.Verify(currentPassword ?? string.Empty, user.PasswordHash)) return;

        failedLogins.RecordFailure(user.Username);
        throw new ValidationException(WrongCurrentPasswordMessage);
    }
}
