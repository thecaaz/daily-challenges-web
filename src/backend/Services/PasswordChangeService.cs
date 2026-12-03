using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

/// <summary>
/// A wrong current password is a 400, not a 401, so the client does not mistake it for an expired session.
/// Every check of the current password counts towards the same limits as login attempts.
/// </summary>
public sealed class PasswordChangeService(
    IUserRepository users,
    SessionIssuer sessions,
    LoginAttemptLimiter attempts,
    KnownDeviceCookie knownDevices,
    PasswordHasher passwords,
    ILogger<PasswordChangeService> logger) : IPasswordChangeService
{
    private const string WrongCurrentPasswordMessage = "Current password is incorrect";
    private const string TooManyAttemptsMessage = "Too many attempts for this account. Please wait a few minutes and try again.";
    private const string UnknownUserMessage = "Session expired. Please log in again.";

    public async Task<AuthResultDto> ChangePasswordAsync(PasswordChange change, HttpResponse response, CancellationToken ct)
    {
        CredentialRules.ValidatePassword(change.NewPassword);
        var user = await users.GetByIdAsync(change.UserId, ct) ?? throw new AuthenticationFailedException(UnknownUserMessage);
        await RequireCurrentPasswordAsync(user, change.CurrentPassword, response.HttpContext, ct);

        user.PasswordHash = await passwords.HashAsync(change.NewPassword, ct);
        user.TokenVersion++;
        await users.UpdateAsync(user, ct);

        logger.LogInformation("User {UserId} changed their password", user.Id);
        knownDevices.Write(response, user);
        return sessions.Issue(user, response);
    }

    private async Task RequireCurrentPasswordAsync(User user, string? currentPassword, HttpContext context, CancellationToken ct)
    {
        var client = context.Connection.RemoteIpAddress;
        var deviceId = knownDevices.DeviceIdFor(context.Request, user);
        var isAllowed = deviceId is null
            ? attempts.TryStartAttempt(user.Username, client)
            : attempts.TryStartAttemptFromKnownDevice(user.Username, client, deviceId);
        if (!isAllowed) throw new TooManyRequestsException(TooManyAttemptsMessage);
        if (!await passwords.VerifyAsync(currentPassword ?? string.Empty, user.PasswordHash, ct))
            throw new ValidationException(WrongCurrentPasswordMessage);
    }
}
