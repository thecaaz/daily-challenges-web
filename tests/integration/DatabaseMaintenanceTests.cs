using DailyChallenges.Data;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;

namespace DailyChallenges.IntegrationTests;

/// <summary>Startup compaction and the WAL size limit, on a real database file.</summary>
public sealed class DatabaseMaintenanceTests : IDisposable
{
    private const int JunkRows = 40;
    private const int JunkRowBytes = 64 * 1024;

    private readonly string _directory = Directory.CreateTempSubdirectory("db-maintenance-").FullName;

    private AppDbContext OpenContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseSqlite($"Data Source={Path.Combine(_directory, "app.db")}")
        .AddInterceptors(new JournalSizeLimitInterceptor())
        .Options);

    [Fact]
    public void A_file_that_is_mostly_free_pages_is_compacted()
    {
        using var db = OpenContext();
        db.Database.Migrate();
        FillAndEmptyJunkTable(db);
        var before = DatabaseSpace.Read(db);

        var compacted = DatabaseCompaction.RunIfWorthwhile(db, NullLogger.Instance);

        var after = DatabaseSpace.Read(db);
        Assert.True(before.FreeShare >= DatabaseCompaction.MinFreeShare);
        Assert.True(compacted);
        Assert.Equal(0, after.FreePageCount);
        Assert.True(after.TotalBytes < before.TotalBytes);
    }

    [Fact]
    public void A_compact_file_is_left_alone()
    {
        using var db = OpenContext();
        db.Database.Migrate();

        Assert.False(DatabaseCompaction.RunIfWorthwhile(db, NullLogger.Instance));
    }

    [Fact]
    public void Compaction_keeps_every_row()
    {
        using var db = OpenContext();
        db.Database.Migrate();
        db.Database.ExecuteSqlRaw("INSERT INTO Games (Name, ResetTime, RankingMode) VALUES ('Kept', '00:00:00', 0)");
        FillAndEmptyJunkTable(db);

        DatabaseCompaction.RunIfWorthwhile(db, NullLogger.Instance);

        Assert.Equal("Kept", db.Games.Single().Name);
    }

    [Fact]
    public void Every_connection_caps_the_wal_file()
    {
        using var db = OpenContext();
        db.Database.OpenConnection();

        var limit = db.Database.SqlQueryRaw<long>("SELECT journal_size_limit AS Value FROM pragma_journal_size_limit()").AsEnumerable().Single();

        Assert.Equal(JournalSizeLimitInterceptor.LimitBytes, limit);
    }

    [Fact]
    public void Pooled_connections_keep_the_wal_limit_when_they_are_opened_again()
    {
        using (var first = OpenContext())
        {
            first.Database.OpenConnection();
            first.Database.CloseConnection();
        }
        using var second = OpenContext();
        second.Database.OpenConnection();

        var limit = second.Database.SqlQueryRaw<long>("SELECT journal_size_limit AS Value FROM pragma_journal_size_limit()").AsEnumerable().Single();

        Assert.Equal(JournalSizeLimitInterceptor.LimitBytes, limit);
    }

    private static void FillAndEmptyJunkTable(AppDbContext db)
    {
        db.Database.ExecuteSqlRaw("CREATE TABLE Junk (Data BLOB NOT NULL)");
        for (var i = 0; i < JunkRows; i++)
            db.Database.ExecuteSqlRaw($"INSERT INTO Junk (Data) VALUES (randomblob({JunkRowBytes}))");
        db.Database.ExecuteSqlRaw("DROP TABLE Junk");
        db.Database.ExecuteSqlRaw("PRAGMA wal_checkpoint(TRUNCATE)");
    }

    public void Dispose()
    {
        SqliteConnection.ClearAllPools();
        Directory.Delete(_directory, recursive: true);
    }
}
