using System.Security.Cryptography;
using System.Text;
using Npgsql;

namespace DailyChallenges.DbMove;

public sealed record TableCheck(string Table, int SqliteRows, int PostgresRows, string Checksum, IReadOnlyList<string> Differences)
{
    public bool Passed => SqliteRows == PostgresRows && Differences.Count == 0;
}

public sealed record IdCounterCheck(string Table, long HighestId, long NextId)
{
    public bool Passed => NextId > HighestId;
}

public sealed record Verification(IReadOnlyList<TableCheck> Tables, IReadOnlyList<IdCounterCheck> IdCounters)
{
    public bool Passed => Tables.All(table => table.Passed) && IdCounters.All(counter => counter.Passed);
}

/// <summary>
/// Compares every row of every table: each side's rows are keyed by primary key and turned into
/// <see cref="Fingerprint"/>s, so a row that arrived with a changed value is found, not only a missing one.
/// Differences name the table, the key and the column, never the values: they may be personal data.
/// Also checks that every id counter is past the highest id, so the app's next insert gets a free id.
/// </summary>
public static class Verifier
{
    private const int MaxReportedDifferences = 10;
    private const char FieldSeparator = '\u001f';

    public static async Task<Verification> VerifyAsync(SqliteSource source, string postgresConnectionString)
    {
        await using var connection = new NpgsqlConnection(postgresConnectionString);
        await connection.OpenAsync();
        var tables = await PostgresSchema.ReadAsync(connection);
        Copier.EnsureSameTables(source, tables);

        var tableChecks = new List<TableCheck>();
        var counterChecks = new List<IdCounterCheck>();
        foreach (var table in tables)
        {
            tableChecks.Add(await CheckTableAsync(source, connection, table));
            if (table.IdentityColumn is { } id) counterChecks.Add(await CheckIdCounterAsync(connection, table, id));
        }
        return new Verification(tableChecks, counterChecks);
    }

    private static async Task<TableCheck> CheckTableAsync(SqliteSource source, NpgsqlConnection connection, Table table)
    {
        var columnNames = table.Columns.Select(column => column.Name).ToList();
        var sqliteRows = Keyed(table, source.Rows(table.Name, columnNames)
            .Select(row => table.Columns.Select((column, i) => Fingerprint.OfSqlite(row[i], column)).ToArray()));
        var postgresRows = Keyed(table, await ReadPostgresRowsAsync(connection, table, columnNames));

        return new TableCheck(table.Name, sqliteRows.Count, postgresRows.Count, Checksum(postgresRows), Differences(table, sqliteRows, postgresRows));
    }

    private static async Task<List<string[]>> ReadPostgresRowsAsync(NpgsqlConnection connection, Table table, List<string> columnNames)
    {
        var sql = $"SELECT {string.Join(", ", columnNames.Select(Sql.Quote))} FROM {Sql.Quote(table.Name)}";
        await using var command = new NpgsqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync();
        var rows = new List<string[]>();
        while (await reader.ReadAsync())
        {
            var row = new string[columnNames.Count];
            for (var i = 0; i < row.Length; i++) row[i] = Fingerprint.OfPostgres(reader.IsDBNull(i) ? null : reader.GetValue(i));
            rows.Add(row);
        }
        return rows;
    }

    /// <summary>Rows by their primary key's fingerprints. Comparing by key needs no common sort order between the two databases.</summary>
    private static SortedDictionary<string, string[]> Keyed(Table table, IEnumerable<string[]> rows)
    {
        var keyIndexes = table.PrimaryKey.Select(key => table.Columns.ToList().FindIndex(column => column.Name == key)).ToList();
        var keyed = new SortedDictionary<string, string[]>(StringComparer.Ordinal);
        foreach (var row in rows)
            keyed[string.Join(FieldSeparator, keyIndexes.Select(i => row[i]))] = row;
        return keyed;
    }

    private static List<string> Differences(Table table, SortedDictionary<string, string[]> sqlite, SortedDictionary<string, string[]> postgres)
    {
        var differences = new List<string>();
        foreach (var key in sqlite.Keys.Union(postgres.Keys).Order(StringComparer.Ordinal))
        {
            if (differences.Count == MaxReportedDifferences) break;

            var label = $"{string.Join("/", table.PrimaryKey)} = {key.Replace(FieldSeparator, '/')}";
            if (!postgres.TryGetValue(key, out var postgresRow)) differences.Add($"{label}: missing in Postgres");
            else if (!sqlite.TryGetValue(key, out var sqliteRow)) differences.Add($"{label}: only in Postgres");
            else
            {
                var changed = table.Columns.Where((_, i) => sqliteRow[i] != postgresRow[i]).Select(column => column.Name).ToList();
                if (changed.Count > 0) differences.Add($"{label}: {string.Join(", ", changed)} differ");
            }
        }
        return differences;
    }

    private static string Checksum(SortedDictionary<string, string[]> rows)
    {
        using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        foreach (var row in rows.Values) hash.AppendData(Encoding.UTF8.GetBytes(string.Join(FieldSeparator, row) + "\n"));
        return Convert.ToHexStringLower(hash.GetHashAndReset())[..12];
    }

    private static async Task<IdCounterCheck> CheckIdCounterAsync(NpgsqlConnection connection, Table table, Column id)
    {
        var sequence = await ScalarAsync(connection, $"SELECT pg_get_serial_sequence('{Sql.Quote(table.Name)}', '{id.Name}')") as string
            ?? throw new InvalidOperationException($"No id counter found for {table.Name}.{id.Name}.");
        var highestId = Convert.ToInt64(await ScalarAsync(connection,
            $"SELECT COALESCE(MAX({Sql.Quote(id.Name)}), 0) FROM {Sql.Quote(table.Name)}"));
        var nextId = Convert.ToInt64(await ScalarAsync(connection,
            $"SELECT CASE WHEN is_called THEN last_value + 1 ELSE last_value END FROM {sequence}"));
        return new IdCounterCheck(table.Name, highestId, nextId);
    }

    private static async Task<object?> ScalarAsync(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        return await command.ExecuteScalarAsync();
    }
}
