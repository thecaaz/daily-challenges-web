using DailyChallenges.Models;

namespace DailyChallenges.Repositories.Contracts;

public interface IFriendRepository
{
    Task<FriendRequest?> GetByIdAsync(int id, CancellationToken ct);
    /// <summary>The single request row between the two users (either direction, any status), or null.</summary>
    Task<FriendRequest?> GetExistingAsync(int userId1, int userId2, CancellationToken ct);
    Task<FriendRequest?> GetRelationshipAsync(int requestingUserId, int targetUserId, CancellationToken ct);
    Task<List<FriendRequest>> GetIncomingPendingAsync(int userId, CancellationToken ct);
    Task<List<FriendRequest>> GetOutgoingPendingAsync(int userId, CancellationToken ct);
    Task<List<User>> GetFriendsAsync(int userId, CancellationToken ct);
    Task<bool> HasAcceptedFriendAsync(int userId, CancellationToken ct);
    /// <summary>Inserts a request. A second row for the same pair (either direction) fails with a unique-violation DbUpdateException.</summary>
    Task<FriendRequest> CreateAsync(FriendRequest fr, CancellationToken ct);
    /// <summary>
    /// Sets the status (Accepted / Declined) and UpdatedAt of a request that is still pending and was sent to
    /// <paramref name="receiverId"/>, in one conditional update. Returns false when it no longer is, so of two
    /// concurrent answers only one succeeds.
    /// </summary>
    Task<bool> TryAnswerPendingAsync(int id, int receiverId, FriendRequestStatus status, DateTime nowUtc, CancellationToken ct);
    /// <summary>
    /// Turns a Declined request back into a new Pending request in the given <paramref name="direction"/>,
    /// created at <paramref name="nowUtc"/>. Returns false when the row is no longer Declined.
    /// </summary>
    Task<bool> ReopenDeclinedAsync(int id, FriendRequestDirection direction, DateTime nowUtc, CancellationToken ct);
    /// <summary>
    /// Deletes the request only while it still has <paramref name="expectedStatus"/>, in one conditional delete,
    /// so a concurrent answer can't be undone. Returns false when it no longer has that status or is gone.
    /// </summary>
    Task<bool> TryDeleteAsync(int id, FriendRequestStatus expectedStatus, CancellationToken ct);
}

/// <summary>Who asks whom in a friend request.</summary>
public sealed record FriendRequestDirection(int SenderId, int ReceiverId);
