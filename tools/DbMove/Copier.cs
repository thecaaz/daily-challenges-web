using System.Diagnostics;
using DailyChallenges.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DailyChallenges.DbMove;

/// <summary>
/// Copies a 1.x SQLite database into an empty Postgres database, in one transaction: either every row arrives or none.
/// 1. The backend's migrations create the schema, exactly as the app expects it.
/// 2. Every table is copied with its original ids (foreign keys stay valid), parents before children, through COPY.
/// 3. Each id counter is moved past the highest copied id, so the next row the app inserts gets a free id.
/// </summary>
public static class Copier
{
    public static async Task<IReadOnlyList<(string Table, int Rows)>> CopyAsync(SqliteSource source, string postgresConnectionString, TextWriter log)
    {
        await MigrateAsync(postgresConnectionString);

        await using var connection = new NpgsqlConnection(postgresConnectionString);
        await connection.OpenAsync();
        var tables = await PostgresSchema.ReadAsync(connection);
        EnsureSameTables(source, tables);
        await EnsureEmptyAsync(connection, tables);

        var copied = new List<(string, int)>();
        await using var transaction = await connection.BeginTransactionAsync();
        foreach (var table in tables)
        {
            var stopwatch = Stopwatch.StartNew();
            var rows = await CopyTableAsync(source, connection, table);
            await MoveIdCounterPastCopiedRowsAsync(connection, table);
            log.WriteLine($"  {table.Name,-24} {rows,7} rows  {stopwatch.ElapsedMilliseconds,6} ms");
            copied.Add((table.Name, rows));
        }
        await transaction.CommitAsync();
        return copied;
    }

    private static async Task MigrateAsync(string connectionString)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connectionString).Options;
        await using var db = new AppDbContext(options);
        await db.Database.MigrateAsync();
    }

    /// <summary>A table only one side has means the two schemas differ: rows would be lost or missing.</summary>
    internal static void EnsureSameTables(SqliteSource source, IReadOnlyList<Table> tables)
    {
        var sqliteTables = source.TableNames();
        var postgresTables = tables.Select(table => table.Name).ToHashSet(StringComparer.Ordinal);
        var onlyInSqlite = sqliteTables.Except(postgresTables).Order().ToList();
        var onlyInPostgres = postgresTables.Except(sqliteTables).Order().ToList();
        if (onlyInSqlite.Count > 0 || onlyInPostgres.Count > 0)
            throw new InvalidOperationException(
                $"The schemas differ. Only in SQLite: {Describe(onlyInSqlite)}. Only in Postgres: {Describe(onlyInPostgres)}.");
    }

    private static async Task EnsureEmptyAsync(NpgsqlConnection connection, IReadOnlyList<Table> tables)
    {
        foreach (var table in tables)
        {
            await using var command = new NpgsqlCommand($"SELECT EXISTS (SELECT 1 FROM {Sql.Quote(table.Name)})", connection);
            if ((bool)(await command.ExecuteScalarAsync())!)
                throw new InvalidOperationException($"The Postgres database is not empty (table {table.Name} has rows). Copy only into a new database.");
        }
    }

    private static async Task<int> CopyTableAsync(SqliteSource source, NpgsqlConnection connection, Table table)
    {
        var columnNames = table.Columns.Select(column => column.Name).ToList();
        var copy = $"COPY {Sql.Quote(table.Name)} ({string.Join(", ", columnNames.Select(Sql.Quote))}) FROM STDIN (FORMAT BINARY)";
        await using var writer = await connection.BeginBinaryImportAsync(copy);
        var rows = 0;
        foreach (var row in source.Rows(table.Name, columnNames))
        {
            await writer.StartRowAsync();
            for (var i = 0; i < table.Columns.Count; i++)
                await WriteValueAsync(writer, SqliteValues.ToPostgres(row[i], table.Columns[i]), table.Columns[i]);
            rows++;
        }
        await writer.CompleteAsync();
        return rows;
    }

    private static Task WriteValueAsync(NpgsqlBinaryImporter writer, object? value, Column column) =>
        value is null ? writer.WriteNullAsync() : writer.WriteAsync(value, SqliteValues.DbType(column));

    private static async Task MoveIdCounterPastCopiedRowsAsync(NpgsqlConnection connection, Table table)
    {
        if (table.IdentityColumn is not { } id) return;

        var sql = $"""
            SELECT setval(pg_get_serial_sequence('{Sql.Quote(table.Name)}', '{id.Name}'), COALESCE(MAX({Sql.Quote(id.Name)}), 0) + 1, false)
            FROM {Sql.Quote(table.Name)}
            """;
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteScalarAsync();
    }

    private static string Describe(List<string> names) => names.Count == 0 ? "none" : string.Join(", ", names);
}

internal static class Sql
{
    /// <summary>Identifiers come from the database's own catalog, never from input.</summary>
    public static string Quote(string identifier) => $"\"{identifier.Replace("\"", "\"\"")}\"";
}
