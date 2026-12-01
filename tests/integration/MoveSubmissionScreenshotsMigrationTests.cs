using DailyChallenges.IntegrationTests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// The screenshot move must keep every byte and every other column, and must not touch rows that reference
/// submissions (the Submissions table is rebuilt to drop the column).
/// </summary>
public class MoveSubmissionScreenshotsMigrationTests
{
    private const string PreviousMigration = "20261104235359_RefreshTokenReuseDetection";
    private const string CopyMigration = "20261201092329_MoveSubmissionScreenshotsToOwnTable";

    private const string LegacyRows =
        "INSERT INTO Users (Id, Username, PasswordHash, IsAdmin, TotalXp, Level, Streak, TokenVersion) VALUES (1, 'alice', 'x', 0, 0, 1, 0, 0);" +
        "INSERT INTO Games (Id, Name, ResetTime, RankingMode) VALUES (1, 'Game', '00:00:00', 0);" +
        "INSERT INTO Submissions (Id, GameId, UserId, Username, Score, ScoreValue, ScreenshotData, ScreenshotContentType, CreatedAt, ScoringDay, XpAwarded) VALUES " +
        " (10, 1, 1, 'alice', '3/6', 3, x'89504E470D0A1A0A0102', 'image/png', '2026-11-01 10:00:00', '2026-11-01 00:00:00', 50)," +
        " (11, 1, NULL, 'anon', 'x', NULL, x'', '', '2026-11-02 10:00:00', '2026-11-02 00:00:00', NULL)," +
        " (12, 1, 1, 'alice', '7', 7, x'52494646000000005745425001', 'image/webp', '2026-11-03 10:00:00', '2026-11-03 00:00:00', 51);" +
        "INSERT INTO XpEvents (Id, UserId, SubmissionId, GameId, ScoringDay, Amount, EventType, CreatedAt) VALUES " +
        " (100, 1, 10, 1, '2026-11-01 00:00:00', 50, 'submission', '2026-11-01 10:00:00');";

    private const string SubmissionColumns =
        "SELECT Id, GameId, UserId, Username, Score, ScoreValue, ScreenshotContentType, CreatedAt, ScoringDay, XpAwarded FROM Submissions ORDER BY Id";

    [Fact]
    public void Every_screenshot_moves_byte_for_byte()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);
        var before = Rows(db, "SELECT Id, ScreenshotData FROM Submissions ORDER BY Id");

        db.MigrateToLatest();

        Assert.Equal(before, Rows(db, "SELECT SubmissionId, Data FROM SubmissionScreenshots ORDER BY SubmissionId"));
    }

    /// <summary>The column is dropped by a separate, non-transactional migration; if that one fails, nothing is lost.</summary>
    [Fact]
    public void After_the_copy_step_every_screenshot_exists_in_both_places()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);
        var before = Rows(db, "SELECT Id, ScreenshotData FROM Submissions ORDER BY Id");

        db.Context.GetService<IMigrator>().Migrate(CopyMigration);

        Assert.Equal(before, Rows(db, "SELECT Id, ScreenshotData FROM Submissions ORDER BY Id"));
        Assert.Equal(before, Rows(db, "SELECT SubmissionId, Data FROM SubmissionScreenshots ORDER BY SubmissionId"));
    }

    [Fact]
    public void Every_other_submission_column_is_kept()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);
        var before = Rows(db, SubmissionColumns);

        db.MigrateToLatest();

        Assert.Equal(before, Rows(db, SubmissionColumns));
    }

    [Fact]
    public void Rows_referencing_submissions_are_untouched_by_the_rebuild()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);

        db.MigrateToLatest();

        Assert.Equal(10L, Rows(db, "SELECT SubmissionId FROM XpEvents WHERE Id = 100").Single()[0]);
    }

    [Fact]
    public void The_screenshot_column_is_gone_and_the_unique_index_is_back()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);

        db.MigrateToLatest();

        Assert.DoesNotContain(Rows(db, "SELECT name FROM pragma_table_info('Submissions')"), row => (string?)row[0] == "ScreenshotData");
        Assert.Throws<Microsoft.Data.Sqlite.SqliteException>(() => db.ExecuteSql(
            "INSERT INTO Submissions (GameId, UserId, Score, ScreenshotContentType, CreatedAt, ScoringDay) " +
            "VALUES (1, 1, '9', '', '2026-11-01 11:00:00', '2026-11-01 00:00:00')"));
    }

    [Fact]
    public void Deleting_a_submission_deletes_its_screenshot()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);
        db.MigrateToLatest();

        db.ExecuteSql("DELETE FROM Submissions WHERE Id = 10");

        Assert.Empty(Rows(db, "SELECT SubmissionId FROM SubmissionScreenshots WHERE SubmissionId = 10"));
    }

    [Fact]
    public void Migrating_down_puts_every_screenshot_back()
    {
        using var db = MigrationTestDb.MigratedTo(PreviousMigration);
        db.ExecuteSql(LegacyRows);
        var before = Rows(db, "SELECT Id, ScreenshotData FROM Submissions ORDER BY Id");
        db.MigrateToLatest();

        db.Context.GetService<IMigrator>().Migrate(PreviousMigration);

        Assert.Equal(before, Rows(db, "SELECT Id, ScreenshotData FROM Submissions ORDER BY Id"));
    }

    private static List<object?[]> Rows(MigrationTestDb db, string sql)
    {
        var connection = db.Context.Database.GetDbConnection();
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        using var reader = command.ExecuteReader();
        var rows = new List<object?[]>();
        while (reader.Read())
        {
            var row = new object?[reader.FieldCount];
            reader.GetValues(row!);
            rows.Add(row.Select(value => value is DBNull ? null : value).ToArray());
        }
        return rows;
    }
}
