using DailyChallenges.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;

namespace DailyChallenges.IntegrationTests.Infrastructure;

/// <summary>
/// One Postgres container for the whole test run, started on first use; Testcontainers removes it when the run ends.
/// A template database is migrated once, and every test database is a copy of it (CREATE DATABASE ... TEMPLATE),
/// which takes milliseconds, so each test class or test gets its own migrated database. The container keeps its data
/// in memory and skips flushing to disk: tests never need it to survive a crash.
/// Generated ids start at <see cref="FirstGeneratedId"/>: Postgres's id counters do not move when a row is inserted
/// with an explicit id, so tests seed rows with small fixed ids and rows the app creates never collide with them.
/// </summary>
internal static class PostgresServer
{
    public const string Image = "postgres:18.7-alpine";

    public const int FirstGeneratedId = 1_000_000;

    private const string TemplateDatabase = "dailychallenges_template";

    private static readonly string RestartIdentitiesSql = $$"""
        DO $$
        DECLARE c record;
        BEGIN
            FOR c IN SELECT table_name, column_name FROM information_schema.columns
                     WHERE table_schema = 'public' AND is_identity = 'YES'
            LOOP
                EXECUTE format('ALTER TABLE %I ALTER COLUMN %I RESTART WITH {{FirstGeneratedId}}', c.table_name, c.column_name);
            END LOOP;
        END $$;
        """;

    private static readonly Lazy<Task<string>> AdminConnectionString = new(StartAsync);

    /// <summary>A new, migrated database. Disposing it drops the database.</summary>
    public static TestDatabase CreateDatabase() => CreateDatabaseAsync().GetAwaiter().GetResult();

    public static async Task<TestDatabase> CreateDatabaseAsync()
    {
        var admin = await AdminConnectionString.Value.ConfigureAwait(false);
        var name = $"test_{Guid.NewGuid():N}";
        await ExecuteAsync(admin, $"CREATE DATABASE \"{name}\" TEMPLATE \"{TemplateDatabase}\"").ConfigureAwait(false);
        return new TestDatabase(admin, name, ForDatabase(admin, name));
    }

    /// <summary>A new database without any tables, for tests that create the schema themselves.</summary>
    public static async Task<TestDatabase> CreateEmptyDatabaseAsync()
    {
        var admin = await AdminConnectionString.Value.ConfigureAwait(false);
        var name = $"empty_{Guid.NewGuid():N}";
        await ExecuteAsync(admin, $"CREATE DATABASE \"{name}\"").ConfigureAwait(false);
        return new TestDatabase(admin, name, ForDatabase(admin, name));
    }

    public static DbContextOptions<AppDbContext> Options(string connectionString) =>
        new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connectionString).Options;

    internal static async Task ExecuteAsync(string connectionString, string sql)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync().ConfigureAwait(false);
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync().ConfigureAwait(false);
    }

    private static async Task<string> StartAsync()
    {
        var container = new PostgreSqlBuilder(Image)
            .WithTmpfsMount("/var/lib/postgresql")
            .WithCommand("-c", "fsync=off", "-c", "synchronous_commit=off", "-c", "full_page_writes=off", "-c", "max_connections=500")
            .Build();
        await container.StartAsync().ConfigureAwait(false);

        var admin = ForDatabase(container.GetConnectionString(), "postgres");
        await ExecuteAsync(admin, $"CREATE DATABASE \"{TemplateDatabase}\"").ConfigureAwait(false);
        var template = ForDatabase(admin, TemplateDatabase);
        await using (var db = new AppDbContext(Options(template)))
            await db.Database.MigrateAsync().ConfigureAwait(false);
        await ExecuteAsync(template, RestartIdentitiesSql).ConfigureAwait(false);
        NpgsqlConnection.ClearAllPools();
        return admin;
    }

    private static string ForDatabase(string connectionString, string database) =>
        new NpgsqlConnectionStringBuilder(connectionString)
        {
            Database = database,
            GssEncryptionMode = GssEncryptionMode.Disable,
        }.ConnectionString;
}

/// <summary>A database of the test container; disposing it closes its pooled connections and drops it.</summary>
internal sealed class TestDatabase(string adminConnectionString, string name, string connectionString) : IDisposable, IAsyncDisposable
{
    public string ConnectionString { get; } = connectionString;

    public async ValueTask DisposeAsync()
    {
        NpgsqlConnection.ClearPool(new NpgsqlConnection(ConnectionString));
        await PostgresServer.ExecuteAsync(adminConnectionString, $"DROP DATABASE IF EXISTS \"{name}\" WITH (FORCE)").ConfigureAwait(false);
    }

    public void Dispose() => DisposeAsync().AsTask().GetAwaiter().GetResult();
}
