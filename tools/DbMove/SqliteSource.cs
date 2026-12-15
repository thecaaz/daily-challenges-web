using Microsoft.Data.Sqlite;

namespace DailyChallenges.DbMove;

/// <summary>
/// The SQLite database of a 1.x release, opened read-only and as immutable: SQLite then needs no helper files next
/// to it (a WAL-mode database otherwise creates its -shm file even to read), so it can be read from a read-only
/// mount. That is safe only while nothing writes to it, which the move requires anyway: the backend is stopped.
/// Immutable reading also skips the write-ahead log, so a database whose -wal file still holds changes is refused.
/// Only a database at the last 1.x migration is accepted: its tables and columns are what the Postgres baseline
/// was generated from.
/// </summary>
public sealed class SqliteSource : IDisposable
{
    public const string LastSqliteMigration = "20261203221709_AddAdminAuditEntries";

    private const string WriteAheadLogSuffix = "-wal";

    private static readonly string[] IgnoredTables = ["__EFMigrationsHistory", "__EFMigrationsLock"];

    private readonly SqliteConnection _connection;

    public SqliteSource(string path)
    {
        if (!File.Exists(path)) throw new FileNotFoundException($"No SQLite database at {path}.", path);
        EnsureNoWriteAheadLog(path);

        _connection = new SqliteConnection(new SqliteConnectionStringBuilder
        {
            DataSource = $"{new Uri(Path.GetFullPath(path)).AbsoluteUri}?immutable=1",
            Mode = SqliteOpenMode.ReadOnly,
            Pooling = false,
        }.ToString());
        _connection.Open();
        EnsureAtLastMigration();
    }

    public IReadOnlySet<string> TableNames()
    {
        using var command = Command("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'");
        using var reader = command.ExecuteReader();
        var names = new HashSet<string>(StringComparer.Ordinal);
        while (reader.Read()) names.Add(reader.GetString(0));
        names.ExceptWith(IgnoredTables);
        return names;
    }

    /// <summary>Every row of <paramref name="table"/>, with the values of <paramref name="columns"/> as SQLite stores them.</summary>
    public IEnumerable<object?[]> Rows(string table, IReadOnlyList<string> columns)
    {
        EnsureColumnsExist(table, columns);
        var columnList = string.Join(", ", columns.Select(Quote));
        using var command = Command($"SELECT {columnList} FROM {Quote(table)}");
        using var reader = command.ExecuteReader();
        while (reader.Read())
        {
            var row = new object?[columns.Count];
            for (var i = 0; i < columns.Count; i++) row[i] = reader.IsDBNull(i) ? null : reader.GetValue(i);
            yield return row;
        }
    }

    public void Dispose() => _connection.Dispose();

    private static void EnsureNoWriteAheadLog(string path)
    {
        var log = new FileInfo(path + WriteAheadLogSuffix);
        if (log is { Exists: true, Length: > 0 })
            throw new InvalidOperationException(
                $"{log.Name} next to the database may hold changes that are not in the database file yet, and they would " +
                "not be copied. Stop the backend cleanly (SQLite folds the log in when the last connection closes), or " +
                $"fold it in yourself: sqlite3 {Path.GetFileName(path)} 'PRAGMA wal_checkpoint(TRUNCATE)'.");
    }

    private void EnsureAtLastMigration()
    {
        using var command = Command("SELECT MAX(MigrationId) FROM __EFMigrationsHistory");
        var last = command.ExecuteScalar() as string;
        if (last != LastSqliteMigration)
            throw new InvalidOperationException(
                $"The SQLite database is at migration {last ?? "(none)"}, not {LastSqliteMigration}. " +
                "Start the last 1.x release on it once, so it migrates, then copy it.");
    }

    private void EnsureColumnsExist(string table, IReadOnlyList<string> columns)
    {
        using var command = Command($"SELECT name FROM pragma_table_info({QuoteLiteral(table)})");
        using var reader = command.ExecuteReader();
        var existing = new HashSet<string>(StringComparer.Ordinal);
        while (reader.Read()) existing.Add(reader.GetString(0));

        var missing = columns.Where(column => !existing.Contains(column)).ToList();
        if (missing.Count > 0)
            throw new InvalidOperationException($"SQLite table {table} has no column {string.Join(", ", missing)}.");
    }

    private SqliteCommand Command(string sql) => new(sql, _connection);

    private static string Quote(string identifier) => $"\"{identifier.Replace("\"", "\"\"")}\"";

    private static string QuoteLiteral(string value) => $"'{value.Replace("'", "''")}'";
}
