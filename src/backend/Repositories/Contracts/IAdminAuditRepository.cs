using DailyChallenges.Models;

namespace DailyChallenges.Repositories;

public interface IAdminAuditRepository
{
    /// <summary>Persists the entry and flushes all pending tracked changes; inside a transaction it commits with it.</summary>
    Task AddAsync(AdminAuditEntry entry, CancellationToken ct);
}
