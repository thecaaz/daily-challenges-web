using DailyChallenges.Data;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Services.Ranking;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.IntegrationTests;

/// <summary>List/read queries must not load image blobs; blob endpoints and write paths still must.</summary>
public class BlobFreeQueryTests
{
    private static readonly DateTime Day1 = new(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc);
    private static readonly byte[] Png = { 0x89, 0x50, 0x4E, 0x47, 1, 2, 3 };
    private const int MissingId = 9999;

    private static (Game Game, Submission Sub) Seed(AppDbContext ctx)
    {
        var user = new User { Id = 1, Username = "user1" };
        var game = new Game { Id = 1, Name = "G", ScreenshotData = Png, ScreenshotContentType = "image/png" };
        ctx.Users.Add(user);
        ctx.Games.Add(game);
        var sub = new Submission
        {
            GameId = 1, UserId = 1, Username = "user1", Score = "10", ScoreValue = 10, ScoringDay = Day1,
            CreatedAt = Day1.AddHours(1), XpAwarded = 50, Screenshot = new SubmissionScreenshot { Data = Png }, ScreenshotContentType = "image/png"
        };
        ctx.Submissions.Add(sub);
        ctx.SaveChanges();
        ctx.ChangeTracker.Clear();
        return (game, sub);
    }

    [Fact]
    public async Task Submission_list_methods_return_every_column_except_the_blob()
    {
        await using var db = new TestDb();
        var (_, seeded) = Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);
        var strategy = new HighestRankingStrategy();

        var results = new List<Submission?>
        {
            (await repo.GetByGameAsync(1, CancellationToken.None)).Single(),
            (await repo.GetTopByScoreValueAsync(new TopScoresQuery(1, 10), strategy, CancellationToken.None)).Single(),
            (await repo.GetTopByScoreValueAsync(new TopScoresQuery(1, 10) { UserId = 1 }, strategy, CancellationToken.None)).Single(),
            (await repo.GetByGameAndDayByScoreValueAsync(1, Day1, strategy, CancellationToken.None)).Single(),
            (await repo.GetByUserAndGamesAndDaysAsync(1, new List<int> { 1 }, new List<DateTime> { Day1 }, CancellationToken.None)).Single(),
            (await repo.GetByGamesAndDaysAsync(new List<int> { 1 }, new List<DateTime> { Day1 }, CancellationToken.None)).Single(),
            (await repo.GetRecentActivityByUsersAsync(new RecentActivityQuery(new[] { 1 }, Day1, 10, 5), CancellationToken.None)).Single(),
            (await repo.GetByGameFilteredAsync(new SubmissionPageQuery(1, 1, 10), CancellationToken.None)).Items.Single(),
            await repo.GetWinnerForGameAndDayAsync(1, Day1, strategy, CancellationToken.None),
            (await repo.GetWinnersForGameAndDaysAsync(1, new List<DateTime> { Day1 }, strategy, CancellationToken.None)).Single(),
            await repo.GetByIdWithoutBlobAsync(seeded.Id, CancellationToken.None),
        };

        Assert.All(results, s =>
        {
            Assert.NotNull(s);
            Assert.Null(s!.Screenshot);
            Assert.Equal("image/png", s.ScreenshotContentType);
            Assert.Equal(seeded.Id, s.Id);
            Assert.Equal(1, s.GameId);
            Assert.Equal(1, s.UserId);
            Assert.Equal("user1", s.Username);
            Assert.Equal("10", s.Score);
            Assert.Equal(10.0, s.ScoreValue);
            Assert.Equal(Day1, s.ScoringDay);
            Assert.Equal(Day1.AddHours(1), s.CreatedAt);
            Assert.Equal(50, s.XpAwarded);
        });
        Assert.Empty(db.Ctx.ChangeTracker.Entries());
    }

    [Fact]
    public async Task Submission_blob_read_returns_the_blob()
    {
        await using var db = new TestDb();
        var (_, seeded) = Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);

        var (data, contentType) = await repo.GetBlobAsync(seeded.Id, CancellationToken.None);

        Assert.Equal(Png, data);
        Assert.Equal("image/png", contentType);
    }

    [Fact]
    public async Task Submission_screenshot_stream_reads_the_exact_bytes()
    {
        await using var db = new TestDb();
        var (_, seeded) = Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);

        await using var stream = await repo.OpenScreenshotAsync(seeded.Id, CancellationToken.None);
        using var copy = new MemoryStream();
        await stream!.CopyToAsync(copy);

        Assert.Equal(Png, copy.ToArray());
    }

    [Fact]
    public async Task Submission_screenshot_stream_is_null_for_a_missing_row()
    {
        await using var db = new TestDb();
        Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);

        Assert.Null(await repo.OpenScreenshotAsync(MissingId, CancellationToken.None));
    }

    [Fact]
    public async Task Submission_screenshot_stream_is_null_for_an_empty_screenshot()
    {
        await using var db = new TestDb();
        var (_, seeded) = Seed(db.Ctx);
        await db.Ctx.SubmissionScreenshots.Where(s => s.SubmissionId == seeded.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(s => s.Data, Array.Empty<byte>()));
        var repo = new EfSubmissionRepository(db.Ctx);

        Assert.Null(await repo.OpenScreenshotAsync(seeded.Id, CancellationToken.None));
    }

    [Fact]
    public async Task Submission_blob_read_returns_null_for_a_missing_row()
    {
        await using var db = new TestDb();
        Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);

        var blob = await repo.GetBlobAsync(MissingId, CancellationToken.None);

        Assert.Equal((null, null), blob);
    }

    [Fact]
    public async Task Submission_update_keeps_the_blob()
    {
        await using var db = new TestDb();
        var (_, seeded) = Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);
        var tracked = await repo.GetByIdAsync(seeded.Id, CancellationToken.None);
        Assert.NotNull(tracked);

        tracked.Score = "11";
        await repo.UpdateAsync(tracked, CancellationToken.None);

        db.Ctx.ChangeTracker.Clear();
        Assert.Equal(Png, (await repo.GetBlobAsync(seeded.Id, CancellationToken.None)).Data);
    }

    [Fact]
    public async Task Submission_delete_removes_the_row()
    {
        await using var db = new TestDb();
        var (_, seeded) = Seed(db.Ctx);
        var repo = new EfSubmissionRepository(db.Ctx);

        await repo.DeleteAsync(seeded.Id, CancellationToken.None);

        Assert.Null(await repo.GetByIdAsync(seeded.Id, CancellationToken.None));
        Assert.False(await db.Ctx.SubmissionScreenshots.AnyAsync(s => s.SubmissionId == seeded.Id));
    }

    [Fact]
    public async Task Game_list_omits_the_blob()
    {
        await using var db = new TestDb();
        Seed(db.Ctx);
        var repo = new EfGameRepository(db.Ctx);

        var listed = (await repo.GetAllAsync(CancellationToken.None)).Single();

        Assert.Null(listed.ScreenshotData);
        Assert.Equal("image/png", listed.ScreenshotContentType);
        Assert.Equal("G", listed.Name);
    }

    [Fact]
    public async Task Game_blob_read_returns_the_blob()
    {
        await using var db = new TestDb();
        var (game, _) = Seed(db.Ctx);
        var repo = new EfGameRepository(db.Ctx);

        var blob = await repo.GetBlobAsync(game.Id, CancellationToken.None);

        Assert.Equal(Png, blob.Data);
    }

    [Fact]
    public async Task Game_update_keeps_the_blob()
    {
        await using var db = new TestDb();
        var (game, _) = Seed(db.Ctx);
        var repo = new EfGameRepository(db.Ctx);
        var tracked = await repo.GetByIdAsync(game.Id, CancellationToken.None);

        tracked!.Name = "Renamed";
        await repo.UpdateAsync(tracked, CancellationToken.None);

        db.Ctx.ChangeTracker.Clear();
        Assert.Equal("Renamed", (await repo.GetAllAsync(CancellationToken.None)).Single().Name);
        Assert.Equal(Png, (await repo.GetBlobAsync(game.Id, CancellationToken.None)).Data);
    }
}

/// <summary>DbUpdateExceptionExtensions.IsUniqueViolation against real SQLite errors.</summary>
public class DbUpdateExceptionExtensionsTests
{
    [Fact]
    public async Task Unique_index_violation_is_detected()
    {
        await using var db = new TestDb();
        db.Ctx.Users.Add(new User { Id = 1, Username = "u" });
        db.Ctx.Games.Add(new Game { Id = 1, Name = "G" });
        db.Ctx.SaveChanges();
        db.Ctx.Favorites.Add(new Favorite { UserId = 1, GameId = 1 });
        db.Ctx.SaveChanges();

        db.Ctx.Favorites.Add(new Favorite { UserId = 1, GameId = 1 });
        var ex = await Assert.ThrowsAsync<DbUpdateException>(() => db.Ctx.SaveChangesAsync());

        Assert.True(ex.IsUniqueViolation());
    }

    [Fact]
    public async Task Primary_key_violation_is_detected()
    {
        await using var db = new TestDb();
        db.Ctx.Games.Add(new Game { Id = 1, Name = "G" });
        db.Ctx.SaveChanges();
        db.Ctx.ChangeTracker.Clear();

        db.Ctx.Games.Add(new Game { Id = 1, Name = "Again" });
        var ex = await Assert.ThrowsAsync<DbUpdateException>(() => db.Ctx.SaveChangesAsync());

        Assert.True(ex.IsUniqueViolation());
    }

    [Fact]
    public async Task Other_constraint_violations_are_not_unique_violations()
    {
        await using var db = new TestDb();
        var violatesNotNull = new Game { Id = 1, Name = null! };
        db.Ctx.Games.Add(violatesNotNull);
        var ex = await Assert.ThrowsAsync<DbUpdateException>(() => db.Ctx.SaveChangesAsync());

        var sqlite = Assert.IsType<SqliteException>(ex.InnerException);
        Assert.Equal(SqliteAssert.ConstraintError, sqlite.SqliteErrorCode);
        Assert.False(ex.IsUniqueViolation());
    }
}
