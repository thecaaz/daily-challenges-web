using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.Data;

/// <summary>
/// Runs <c>VACUUM</c> at startup when much of the database file is free pages (SQLite never gives them back
/// by itself, e.g. after the screenshots moved to their own table). It runs before the app serves requests,
/// only when there is room on disk for the copy VACUUM writes, and a failure is logged without stopping the
/// startup: an uncompacted database works exactly as before.
/// </summary>
public static class DatabaseCompaction
{
    /// <summary>Below this share of free pages the file is left alone, so ordinary deletes never trigger a VACUUM.</summary>
    public const double MinFreeShare = 0.25;

    /// <summary>VACUUM builds a temporary copy and writes the result through the WAL: about twice the used size.</summary>
    public const int DiskSpaceFactor = 2;

    private static readonly TimeSpan VacuumTimeout = TimeSpan.FromMinutes(30);

    /// <returns>True when the database was compacted.</returns>
    public static bool RunIfWorthwhile(AppDbContext db, ILogger logger)
    {
        try
        {
            var before = DatabaseSpace.Read(db);
            var availableDiskBytes = AvailableDiskBytes(db);
            if (!ShouldCompact(before, availableDiskBytes))
            {
                LogSkipped(logger, before, availableDiskBytes);
                return false;
            }

            Compact(db);
            logger.LogInformation("Compacted the database from {Before} to {After} bytes", before.TotalBytes, DatabaseSpace.Read(db).TotalBytes);
            return true;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Database compaction failed; the database is unchanged and the app starts normally");
            return false;
        }
    }

    /// <summary>Worth it when at least <see cref="MinFreeShare"/> of the pages are free and the disk has room for the copy.</summary>
    public static bool ShouldCompact(DatabaseSpace space, long? availableDiskBytes) =>
        space.FreeShare >= MinFreeShare
        && availableDiskBytes is long available
        && available >= space.UsedBytes * DiskSpaceFactor;

    private static void Compact(AppDbContext db)
    {
        var previousTimeout = db.Database.GetCommandTimeout();
        db.Database.SetCommandTimeout(VacuumTimeout);
        try
        {
            db.Database.ExecuteSqlRaw("VACUUM;");
            db.Database.ExecuteSqlRaw("PRAGMA wal_checkpoint(TRUNCATE);");
        }
        finally
        {
            db.Database.SetCommandTimeout(previousTimeout);
        }
    }

    /// <summary>Null for an in-memory database or when the drive cannot be inspected; compaction is then skipped.</summary>
    private static long? AvailableDiskBytes(AppDbContext db)
    {
        var dataSource = db.Database.GetDbConnection().DataSource;
        if (string.IsNullOrEmpty(dataSource) || !File.Exists(dataSource)) return null;

        var directory = Path.GetDirectoryName(Path.GetFullPath(dataSource))!;
        return new DriveInfo(directory).AvailableFreeSpace;
    }

    private static void LogSkipped(ILogger logger, DatabaseSpace space, long? availableDiskBytes)
    {
        if (space.FreeShare < MinFreeShare) return;

        logger.LogWarning(
            "Database compaction skipped: {FreeShare:P0} of the file is free, but only {Available} bytes are available on disk ({Needed} needed)",
            space.FreeShare, availableDiskBytes, space.UsedBytes * DiskSpaceFactor);
    }
}

/// <summary>The database file's pages: how many there are, how many are free, and their size.</summary>
public sealed record DatabaseSpace(long PageCount, long FreePageCount, long PageSize)
{
    public long TotalBytes => PageCount * PageSize;

    public long UsedBytes => (PageCount - FreePageCount) * PageSize;

    public double FreeShare => PageCount == 0 ? 0 : (double)FreePageCount / PageCount;

    private const string PageCountQuery = "SELECT page_count AS Value FROM pragma_page_count()";
    private const string FreePageCountQuery = "SELECT freelist_count AS Value FROM pragma_freelist_count()";
    private const string PageSizeQuery = "SELECT page_size AS Value FROM pragma_page_size()";

    public static DatabaseSpace Read(AppDbContext db) => new(
        ReadNumber(db, PageCountQuery),
        ReadNumber(db, FreePageCountQuery),
        ReadNumber(db, PageSizeQuery));

    private static long ReadNumber(AppDbContext db, string query) =>
        db.Database.SqlQueryRaw<long>(query).AsEnumerable().Single();
}
