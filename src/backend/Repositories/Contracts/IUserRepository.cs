using DailyChallenges.Models;

namespace DailyChallenges.Repositories.Contracts;

public interface IUserRepository
{
    Task<(List<User> Items, int TotalCount)> GetPagedAsync(int page, int pageSize, string? search, CancellationToken ct);
    Task<User?> GetByIdAsync(int userId, CancellationToken ct);

    /// <summary>
    /// Loads the user and locks its row until the transaction ends, so a read-modify-write of the user (XP, level)
    /// never overwrites a concurrent one. Call it inside a transaction.
    /// </summary>
    Task<User?> GetByIdForUpdateAsync(int userId, CancellationToken ct);

    /// <summary>Makes registrations wait for each other until the transaction ends. Call it inside a transaction.</summary>
    Task LockRegistrationsAsync(CancellationToken ct);

    Task<User?> GetByUsernameAsync(string username, CancellationToken ct);
    Task<bool> ExistsWithUsernameAsync(string username, CancellationToken ct);
    Task<bool> IsEmptyAsync(CancellationToken ct);
    Task<User> CreateAsync(User user, CancellationToken ct);
    Task<User> UpdateAsync(User user, CancellationToken ct);
}
