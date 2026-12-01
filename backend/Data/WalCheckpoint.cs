using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.Data;

/// <summary>
/// Shrinks the SQLite WAL file back to zero. SQLite keeps the file at the size of its largest burst of writes
/// (113 MB seen on a dev database after migrations); a TRUNCATE checkpoint copies its pages into the database
/// and empties it. Done at startup and hourly, so no request ever pays for it.
/// </summary>
public static class WalCheckpoint
{
    private const string TruncateCheckpoint = "PRAGMA wal_checkpoint(TRUNCATE);";

    public static void Truncate(AppDbContext db) => db.Database.ExecuteSqlRaw(TruncateCheckpoint);

    public static Task TruncateAsync(AppDbContext db, CancellationToken ct) => db.Database.ExecuteSqlRawAsync(TruncateCheckpoint, ct);
}
