using DailyChallenges.Achievements;
using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Mapping;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class AdminUserService(
    IUserRepository users,
    IXpService xp,
    LevelCalculator levels,
    ITransactionRunner transactions,
    IAchievementService achievements,
    PasswordHasher passwords,
    IAdminAuditRepository audit,
    TimeProvider time,
    ILogger<AdminUserService> logger) : IAdminUserService
{
    private const string DefaultXpAdjustmentReason = "admin_adjustment";
    private const string ZeroDeltaMessage = "Delta must be non-zero";
    private const string PasswordRequiredMessage = "NewPassword is required";
    private const string OtherAdminPasswordMessage = "Cannot reset another admin's password";
    private const string OwnPasswordMessage = "Change your own password with your current password instead";

    private DateTime TodayUtc => time.GetUtcNow().UtcDateTime.Date;

    public async Task<(List<UserDto> Items, int TotalCount)> GetUsersAsync(int page, int pageSize, string? search, CancellationToken ct)
    {
        var (pageUsers, total) = await users.GetPagedAsync(page, pageSize, search, ct);
        var items = pageUsers.Select(u => DtoMapper.ToDto(u, levels, TodayUtc)).ToList();
        return (items, total);
    }

    /// <summary>
    /// The read-modify-write of TotalXp runs inside BEGIN IMMEDIATE, with the user loaded inside the
    /// transaction, so a concurrent submission or day win cannot overwrite it.
    /// </summary>
    public async Task<UserDto> AdjustXpAsync(XpAdjustment adjustment, CancellationToken ct)
    {
        if (adjustment.Delta == 0) throw new ValidationException(ZeroDeltaMessage);

        var effective = adjustment with { Reason = adjustment.Reason ?? DefaultXpAdjustmentReason };
        await transactions.RunAsync(() => xp.AdjustXpAsync(effective, ct), ct);

        logger.LogInformation("An admin adjusted the XP of a user by {Delta}", effective.Delta);

        await achievements.CheckAndAwardAsync(effective.UserId, AchievementTrigger.LevelUp);

        var user = await GetExistingUserAsync(effective.UserId, ct);
        return DtoMapper.ToDto(user, levels, TodayUtc);
    }

    /// <summary>
    /// Bumping TokenVersion ends every existing session of the user. Admin accounts are refused, the caller's own
    /// included: without proof of the current password, a stolen admin access token could otherwise take the
    /// account over for good. Admins change their own password through /api/auth/password.
    /// The new password and the audit entry naming the admin are saved together or not at all.
    /// </summary>
    public async Task SetPasswordAsync(int userId, string? newPassword, int requestingAdminId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(newPassword)) throw new ValidationException(PasswordRequiredMessage);
        CredentialRules.ValidatePassword(newPassword);

        var user = await GetExistingUserAsync(userId, ct);
        if (user.IsAdmin)
            throw new ForbiddenException(userId == requestingAdminId ? OwnPasswordMessage : OtherAdminPasswordMessage);

        user.PasswordHash = await passwords.HashAsync(newPassword, ct);
        user.TokenVersion++;
        await transactions.RunAsync(async () =>
        {
            await users.UpdateAsync(user, ct);
            await audit.AddAsync(AuditEntry(requestingAdminId, AdminAuditActions.PasswordReset, userId), ct);
            return true;
        }, ct);

        logger.LogInformation("An admin reset the password of a user");
    }

    private AdminAuditEntry AuditEntry(int adminUserId, string action, int targetUserId) => new()
    {
        CreatedAt = time.GetUtcNow().UtcDateTime,
        AdminUserId = adminUserId,
        Action = action,
        TargetUserId = targetUserId,
    };

    private async Task<User> GetExistingUserAsync(int userId, CancellationToken ct) =>
        await users.GetByIdAsync(userId, ct) ?? throw new NotFoundException($"User {userId} not found");
}
