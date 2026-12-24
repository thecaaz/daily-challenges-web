using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;

namespace DailyChallenges.Services;

/// <summary>
/// Admin user delete. Every dependent row is handled inside one transaction before the user row goes
/// (see <see cref="IUserDeletionRepository"/>); submissions stay but are anonymized. The audit entries (who
/// deleted whom, and where the user's leagues went) are written in the same transaction.
/// </summary>
public sealed class AdminUserDeletionService(
    ITransactionRunner transactions,
    IUserDeletionRepository accounts,
    IAdminAuditRepository audit,
    TimeProvider time,
    ILogger<AdminUserDeletionService> logger) : IAdminUserDeletionService
{
    private sealed record DeletionSummary(int FriendRequests, int Invitations, int OwnedLeagues);

    private sealed record Deletion(int UserId, int AdminUserId);

    public async Task DeleteUserAsync(int userId, int requestingAdminId, CancellationToken ct)
    {
        if (userId == requestingAdminId) throw new ValidationException("Cannot delete your own account");

        var summary = await transactions.RunAsync(() => DeleteWithDependentsAsync(new Deletion(userId, requestingAdminId), ct), ct);

        logger.LogInformation(
            "An admin deleted a user ({FriendRequests} friend requests, {Invitations} invitations, {Leagues} owned leagues handled)",
            summary.FriendRequests, summary.Invitations, summary.OwnedLeagues);
    }

    private async Task<DeletionSummary> DeleteWithDependentsAsync(Deletion deletion, CancellationToken ct)
    {
        var userId = deletion.UserId;
        var user = await GetDeletableUserAsync(userId, ct);
        var friendRequests = await accounts.DeleteFriendRequestsAsync(userId, ct);
        var invitations = await accounts.DeleteLeagueInvitationsAsync(userId, ct);
        var ownedLeagues = await HandOverOwnedLeaguesAsync(deletion, ct);
        await accounts.AnonymizeSubmissionsAsync(userId, ct);

        user.TokenVersion++;
        await accounts.RemoveUserAsync(user, ct);
        await AuditAsync(deletion, AdminAuditActions.UserDeleted, null, ct);
        return new DeletionSummary(friendRequests, invitations, ownedLeagues);
    }

    private async Task<User> GetDeletableUserAsync(int userId, CancellationToken ct)
    {
        var user = await accounts.GetUserAsync(userId, ct) ?? throw new NotFoundException($"User {userId} not found");
        if (user.IsAdmin) throw new ForbiddenException("Cannot delete an admin account");
        return user;
    }

    /// <summary>Returns the number of leagues the user owned.</summary>
    private async Task<int> HandOverOwnedLeaguesAsync(Deletion deletion, CancellationToken ct)
    {
        var ownedLeagues = await accounts.GetOwnedLeaguesAsync(deletion.UserId, ct);
        foreach (var league in ownedLeagues)
            await HandOverLeagueAsync(league, deletion, ct);
        return ownedLeagues.Count;
    }

    /// <summary>The longest-standing other member becomes owner; a league nobody else is in is deleted.</summary>
    private async Task HandOverLeagueAsync(League league, Deletion deletion, CancellationToken ct)
    {
        var heir = await accounts.GetLongestStandingOtherMemberAsync(league.Id, deletion.UserId, ct);
        if (heir == null)
        {
            accounts.RemoveLeague(league);
            await AuditAsync(deletion, AdminAuditActions.LeagueDeleted, $"league={league.Id}", ct);
            logger.LogInformation("League {LeagueId} deleted with its only member, the deleted user", league.Id);
            return;
        }

        league.OwnerId = heir.UserId;
        heir.Role = LeagueRole.Owner;
        await AuditAsync(deletion, AdminAuditActions.LeagueHandedOver, $"league={league.Id},new_owner={heir.UserId}", ct);
        logger.LogInformation("League {LeagueId} transferred from the deleted user to another member", league.Id);
    }

    private Task AuditAsync(Deletion deletion, string action, string? details, CancellationToken ct) =>
        audit.AddAsync(new AdminAuditEntry
        {
            CreatedAt = time.GetUtcNow().UtcDateTime,
            AdminUserId = deletion.AdminUserId,
            Action = action,
            TargetUserId = deletion.UserId,
            Details = details,
        }, ct);
}
