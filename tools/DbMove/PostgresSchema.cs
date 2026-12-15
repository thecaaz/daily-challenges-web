using Npgsql;

namespace DailyChallenges.DbMove;

public sealed record Column(string Name, string Type, bool IsIdentity);

public sealed record Table(string Name, IReadOnlyList<Column> Columns, IReadOnlyList<string> PrimaryKey)
{
    public Column? IdentityColumn => Columns.FirstOrDefault(column => column.IsIdentity);
}

/// <summary>
/// The tables of the Postgres schema the migrations created, in an order that copies every row after the rows its
/// foreign keys point to. Generated columns are left out: Postgres computes them itself. EF's own tables are left out.
/// </summary>
public static class PostgresSchema
{
    public const string MigrationHistoryTable = "__EFMigrationsHistory";

    public static async Task<IReadOnlyList<Table>> ReadAsync(NpgsqlConnection connection)
    {
        var columns = await ReadColumnsAsync(connection);
        var primaryKeys = await ReadPrimaryKeysAsync(connection);
        var references = await ReadReferencesAsync(connection);

        var tables = columns.Keys
            .Where(name => name != MigrationHistoryTable)
            .ToDictionary(name => name, name => new Table(name, columns[name], primaryKeys[name]));
        return ParentsFirst(tables, references);
    }

    private static async Task<Dictionary<string, List<Column>>> ReadColumnsAsync(NpgsqlConnection connection)
    {
        const string sql = """
            SELECT table_name, column_name, udt_name, is_identity = 'YES'
            FROM information_schema.columns
            WHERE table_schema = 'public' AND is_generated = 'NEVER'
            ORDER BY table_name, ordinal_position
            """;
        var columns = new Dictionary<string, List<Column>>();
        await foreach (var row in QueryAsync(connection, sql))
        {
            var table = row.GetString(0);
            if (!columns.TryGetValue(table, out var list)) columns[table] = list = [];
            list.Add(new Column(row.GetString(1), row.GetString(2), row.GetBoolean(3)));
        }
        return columns;
    }

    private static async Task<Dictionary<string, List<string>>> ReadPrimaryKeysAsync(NpgsqlConnection connection)
    {
        const string sql = """
            SELECT tc.table_name, kcu.column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
            WHERE tc.table_schema = 'public' AND tc.constraint_type = 'PRIMARY KEY'
            ORDER BY tc.table_name, kcu.ordinal_position
            """;
        var keys = new Dictionary<string, List<string>>();
        await foreach (var row in QueryAsync(connection, sql))
        {
            var table = row.GetString(0);
            if (!keys.TryGetValue(table, out var list)) keys[table] = list = [];
            list.Add(row.GetString(1));
        }
        return keys;
    }

    /// <summary>Child table -> the tables its foreign keys point to.</summary>
    private static async Task<List<(string Child, string Parent)>> ReadReferencesAsync(NpgsqlConnection connection)
    {
        const string sql = """
            SELECT child.relname, parent.relname
            FROM pg_constraint c
            JOIN pg_class child ON child.oid = c.conrelid
            JOIN pg_class parent ON parent.oid = c.confrelid
            JOIN pg_namespace n ON n.oid = child.relnamespace
            WHERE c.contype = 'f' AND n.nspname = 'public'
            """;
        var references = new List<(string, string)>();
        await foreach (var row in QueryAsync(connection, sql))
            references.Add((row.GetString(0), row.GetString(1)));
        return references;
    }

    private static List<Table> ParentsFirst(Dictionary<string, Table> tables, List<(string Child, string Parent)> references)
    {
        var ordered = new List<Table>();
        var placed = new HashSet<string>();
        while (placed.Count < tables.Count)
        {
            var ready = tables.Keys
                .Where(name => !placed.Contains(name))
                .Where(name => references.All(r => r.Child != name || r.Parent == name || placed.Contains(r.Parent)))
                .Order(StringComparer.Ordinal)
                .ToList();
            if (ready.Count == 0)
                throw new InvalidOperationException("The foreign keys form a cycle; the tables cannot be copied parents first.");

            ordered.AddRange(ready.Select(name => tables[name]));
            placed.UnionWith(ready);
        }
        return ordered;
    }

    private static async IAsyncEnumerable<NpgsqlDataReader> QueryAsync(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync()) yield return reader;
    }
}
