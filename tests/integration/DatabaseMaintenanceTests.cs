using DailyChallenges.Data;
using DailyChallenges.Observability;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using DailyChallenges.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace DailyChallenges.IntegrationTests;

/// <summary>Startup compaction and WAL truncation, on a real database file.</summary>
public sealed class DatabaseMaintenanceTests : IDisposable
{
    private const int JunkRows = 40;
    private const int JunkRowBytes = 64 * 1024;

    private readonly string _directory = Directory.CreateTempSubdirectory("db-maintenance-").FullName;

    private string DatabasePath => Path.Combine(_directory, "app.db");

    private AppDbContext OpenContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseSqlite($"Data Source={DatabasePath}")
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
    public void Truncating_empties_the_wal_file()
    {
        using var db = OpenContext();
        db.Database.Migrate();
        db.Database.ExecuteSqlRaw("PRAGMA journal_mode = WAL");
        FillAndEmptyJunkTable(db);
        var walBefore = new FileInfo($"{DatabasePath}-wal").Length;

        WalCheckpoint.Truncate(db);

        Assert.True(walBefore > JunkRows * JunkRowBytes / 2);
        Assert.Equal(0, new FileInfo($"{DatabasePath}-wal").Length);
    }

    [Fact]
    public async Task The_hourly_maintenance_empties_the_wal_file()
    {
        using (var db = OpenContext())
        {
            db.Database.Migrate();
            db.Database.ExecuteSqlRaw("PRAGMA journal_mode = WAL");
            FillAndEmptyJunkTable(db);
        }
        using var services = new ServiceCollection()
            .AddDbContext<AppDbContext>(options => options.UseSqlite($"Data Source={DatabasePath}"))
            .AddMetrics()
            .AddSingleton<AppMetrics>()
            .BuildServiceProvider();
        var maintenance = new ScoringDayBackgroundService(
            services.GetRequiredService<IServiceScopeFactory>(), NullLogger<ScoringDayBackgroundService>.Instance, TimeProvider.System,
            services.GetRequiredService<AppMetrics>());

        await maintenance.TruncateWalAsync(CancellationToken.None);

        Assert.Equal(0, new FileInfo($"{DatabasePath}-wal").Length);
    }

    private static void FillAndEmptyJunkTable(AppDbContext db)
    {
        db.Database.ExecuteSqlRaw("CREATE TABLE Junk (Data BLOB NOT NULL)");
        for (var i = 0; i < JunkRows; i++)
            db.Database.ExecuteSqlRaw($"INSERT INTO Junk (Data) VALUES (randomblob({JunkRowBytes}))");
        db.Database.ExecuteSqlRaw("DROP TABLE Junk");
    }

    public void Dispose()
    {
        SqliteConnection.ClearAllPools();
        Directory.Delete(_directory, recursive: true);
    }
}
