using DailyChallenges.DTOs;

namespace DailyChallenges.Services.Contracts;

public interface IPasswordChangeService
{
    /// <summary>
    /// Changes the caller's password after checking the current one, ends every other session (TokenVersion is
    /// bumped) and starts a new one on <paramref name="response"/>. Throws ValidationException for a wrong current
    /// password or an invalid new one, and TooManyRequestsException while the account has too many failed attempts.
    /// </summary>
    Task<AuthResultDto> ChangePasswordAsync(PasswordChange change, HttpResponse response, CancellationToken ct);
}
