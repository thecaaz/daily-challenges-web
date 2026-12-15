using DailyChallenges.Data;
using DailyChallenges.DbMove;
using DailyChallenges.IntegrationTests.Infrastructure;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// The move from a 1.x SQLite database to Postgres (tools/DbMove), on a SQLite file built from the last 1.x schema
/// (Fixtures/sqlite-1x-schema.sql) with made-up rows that cover each column type.
/// </summary>
public sealed class DbMoveTests : IAsyncLifetime
{
    private static readonly byte[] Screenshot = [0x52, 0x49, 0x46, 0x46, 0x00, 0xFF, 0x10, 0x20];
    private static readonly byte[] Thumbnail = [0xFF, 0xD8, 0xFF, 0x01];

    private readonly string _sqlitePath = Path.Combine(Path.GetTempPath(), $"dbmove-{Guid.NewGuid():N}.db");
    private TestDatabase _postgres = null!;

    public async Task InitializeAsync()
    {
        _postgres = await PostgresServer.CreateEmptyDatabaseAsync();
        CreateSqliteDatabase();
    }

    public async Task DisposeAsync()
    {
        await _postgres.DisposeAsync();
        SqliteConnection.ClearAllPools();
        File.Delete(_sqlitePath);
    }

    [Fact]
    public async Task The_copy_passes_verification_and_keeps_every_value()
    {
        var verification = await CopyAsync();

        Assert.True(verification.Passed, Describe(verification));
        await using var db = PostgresContext();
        var user = await db.Users.SingleAsync(u => u.Id == 7);
        Assert.Equal("Zoë_Admin", user.Username);
        Assert.True(user.IsAdmin);
        Assert.Equal(new DateTime(2026, 12, 4, 10, 5, 49, 756, 230, DateTimeKind.Utc), user.LastSubmissionAt);
        Assert.Equal(new TimeSpan(7, 0, 0), (await db.Games.SingleAsync()).ResetTime);
        Assert.Equal(Screenshot, (await db.SubmissionScreenshots.SingleAsync()).Data);
        Assert.Equal(1234.5, (await db.Submissions.SingleAsync()).ScoreValue);
    }

    [Fact]
    public async Task Usernames_still_match_without_regard_to_case()
    {
        await CopyAsync();

        await using var db = PostgresContext();
        Assert.True(await db.Users.AnyAsync(u => u.Username == "zoë_admin"));
    }

    [Fact]
    public async Task The_next_row_the_app_inserts_gets_a_free_id()
    {
        await CopyAsync();

        await using var db = PostgresContext();
        db.XpEvents.Add(new Models.XpEvent { UserId = 7, Amount = 1, EventType = "admin_adjustment", CreatedAt = DateTime.UtcNow });
        await db.SaveChangesAsync();

        Assert.Equal(43, await db.XpEvents.MaxAsync(e => e.Id));
    }

    [Fact]
    public async Task A_database_with_rows_is_never_copied_into()
    {
        await CopyAsync();

        using var source = new SqliteSource(_sqlitePath);
        var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => Copier.CopyAsync(source, _postgres.ConnectionString, TextWriter.Null));
        Assert.Contains("not empty", ex.Message);
    }

    [Fact]
    public async Task Verification_names_the_row_and_column_of_a_changed_value()
    {
        await CopyAsync();
        await PostgresServer.ExecuteAsync(_postgres.ConnectionString, """UPDATE "Users" SET "Username" = 'ZOË_ADMIN' WHERE "Id" = 7""");

        using var source = new SqliteSource(_sqlitePath);
        var verification = await Verifier.VerifyAsync(source, _postgres.ConnectionString);

        Assert.False(verification.Passed);
        Assert.Equal(["Id = 7: Username differ"], verification.Tables.Single(t => t.Table == "Users").Differences);
    }

    [Fact]
    public async Task Verification_fails_when_an_id_counter_was_not_moved()
    {
        await CopyAsync();
        await PostgresServer.ExecuteAsync(_postgres.ConnectionString, """SELECT setval(pg_get_serial_sequence('"Users"', 'Id'), 1, false)""");

        using var source = new SqliteSource(_sqlitePath);
        var verification = await Verifier.VerifyAsync(source, _postgres.ConnectionString);

        Assert.False(verification.IdCounters.Single(c => c.Table == "Users").Passed);
    }

    /// <summary>
    /// SQLite never enforced varchar lengths; Postgres does. The copy stops, and nothing of it is kept, not even the
    /// users copied before the league.
    /// </summary>
    [Fact]
    public async Task A_value_too_long_for_its_column_stops_the_copy_and_keeps_nothing()
    {
        ExecuteSqlite($"""INSERT INTO "Leagues" ("Id", "Name", "OwnerId", "CreatedAt") VALUES (1, '{new string('x', 101)}', 7, '2026-12-01 10:00:00')""");

        var ex = await Assert.ThrowsAsync<PostgresException>(() => CopyAsync());

        Assert.Equal(PostgresErrorCodes.StringDataRightTruncation, ex.SqlState);
        await using var db = PostgresContext();
        Assert.False(await db.Users.AnyAsync());
    }

    [Fact]
    public void A_database_not_at_the_last_1x_migration_is_refused()
    {
        ExecuteSqlite($"""DELETE FROM "__EFMigrationsHistory" WHERE "MigrationId" = '{SqliteSource.LastSqliteMigration}'""");

        var ex = Assert.Throws<InvalidOperationException>(() => new SqliteSource(_sqlitePath));
        Assert.Contains(SqliteSource.LastSqliteMigration, ex.Message);
    }

    /// <summary>Immutable reading skips the write-ahead log, so a change still in it would be missing from the copy.</summary>
    [Fact]
    public void A_database_with_changes_still_in_its_write_ahead_log_is_refused()
    {
        ExecuteSqlite("PRAGMA journal_mode = WAL");
        using var writer = new SqliteConnection($"Data Source={_sqlitePath};Pooling=False");
        writer.Open();
        using (var change = new SqliteCommand("""PRAGMA wal_autocheckpoint = 0; UPDATE "Users" SET "TotalXp" = 1 WHERE "Id" = 8;""", writer))
            change.ExecuteNonQuery();

        var ex = Assert.Throws<InvalidOperationException>(() => new SqliteSource(_sqlitePath));

        Assert.Contains("-wal", ex.Message);
    }

    private async Task<Verification> CopyAsync()
    {
        using var source = new SqliteSource(_sqlitePath);
        await Copier.CopyAsync(source, _postgres.ConnectionString, TextWriter.Null);
        return await Verifier.VerifyAsync(source, _postgres.ConnectionString);
    }

    private AppDbContext PostgresContext() => new(PostgresServer.Options(_postgres.ConnectionString));

    /// <summary>Values as the 1.x release stored them: 0/1 booleans, text timestamps with 100 ns digits, text intervals.</summary>
    private void CreateSqliteDatabase()
    {
        ExecuteSqlite(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", "sqlite-1x-schema.sql")));
        ExecuteSqlite("""
            INSERT INTO "Users" ("Id", "IsAdmin", "LastSubmissionAt", "Level", "PasswordHash", "Streak", "TokenVersion", "TotalXp", "Username")
            VALUES (7, 1, '2026-12-04 10:05:49.7562301', 22, 'hash', 6, 0, 86364, 'Zoë_Admin'),
                   (8, 0, NULL, 1, 'hash', 0, 2, 0, 'second');
            INSERT INTO "Games" ("Id", "Description", "Name", "RankingMode", "ResetTime", "ScreenshotContentType", "ScreenshotData", "Url")
            VALUES (3, NULL, 'TimeGuessr', 0, '07:00:00', NULL, NULL, 'https://example.com/');
            INSERT INTO "Submissions" ("Id", "CreatedAt", "GameId", "Score", "ScoreValue", "ScoringDay", "ScreenshotContentType", "UserId", "Username", "XpAwarded")
            VALUES (11, '2026-03-23 17:18:57.2726382', 3, '1234.5', 1234.5, '2026-03-23 00:00:00', 'image/webp', 7, 'Zoë_Admin', 50);
            INSERT INTO "SubmissionScreenshots" ("SubmissionId", "Data") VALUES (11, x'5249464600FF1020');
            INSERT INTO "SubmissionThumbnails" ("SubmissionId", "Data", "ContentType") VALUES (11, x'FFD8FF01', 'image/jpeg');
            INSERT INTO "XpEvents" ("Id", "UserId", "SubmissionId", "GameId", "ScoringDay", "Amount", "EventType", "Details", "CreatedAt")
            VALUES (42, 7, 11, 3, '2026-03-23 00:00:00', 50, 'submission', 'streak=1,bonus=0%', '2026-03-23 17:18:57.3');
            INSERT INTO "FriendRequests" ("Id", "SenderId", "ReceiverId", "Status", "CreatedAt", "UpdatedAt")
            VALUES (5, 8, 7, 1, '2026-05-11 10:45:39.0618733', '2026-05-11 11:00:00');
            INSERT INTO "RevokedRefreshTokens" ("Jti", "ExpiresAt", "Reason", "RevokedAt")
            VALUES ('4aaa4aee463949e7aa8d3763f083d11e', '2026-12-05 12:00:27', 0, '2026-11-05 12:07:26.9757508');
            """);
    }

    private void ExecuteSqlite(string sql)
    {
        using var connection = new SqliteConnection($"Data Source={_sqlitePath};Pooling=False");
        connection.Open();
        using var command = new SqliteCommand(sql, connection);
        command.ExecuteNonQuery();
    }

    private static string Describe(Verification verification) =>
        string.Join("; ", verification.Tables.SelectMany(t => t.Differences.Select(d => $"{t.Table}: {d}")));
}
