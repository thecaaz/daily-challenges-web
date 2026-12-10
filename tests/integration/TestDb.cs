using DailyChallenges.Data;
using DailyChallenges.IntegrationTests.Infrastructure;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// An AppDbContext on its own migrated Postgres database (see <see cref="PostgresServer"/>), so tests are fully
/// independent. Disposing it drops the database.
/// </summary>
internal sealed class TestDb : IAsyncDisposable
{
    private readonly TestDatabase _database;

    public AppDbContext Ctx { get; }

    public TestDb()
    {
        _database = PostgresServer.CreateDatabase();
        Ctx = new AppDbContext(PostgresServer.Options(_database.ConnectionString));
    }

    /// <summary>A second context on the same database, as a second request would have.</summary>
    public AppDbContext NewContext() => new(PostgresServer.Options(_database.ConnectionString));

    public async ValueTask DisposeAsync()
    {
        await Ctx.DisposeAsync();
        await _database.DisposeAsync();
    }
}
