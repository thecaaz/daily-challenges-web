using DailyChallenges.Data;
using DailyChallenges.Models;

namespace DailyChallenges.Repositories;

public sealed class EfAdminAuditRepository(AppDbContext db) : IAdminAuditRepository
{
    public async Task AddAsync(AdminAuditEntry entry, CancellationToken ct)
    {
        db.AdminAuditEntries.Add(entry);
        await db.SaveChangesAsync(ct);
    }
}
