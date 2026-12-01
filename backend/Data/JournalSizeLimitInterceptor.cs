using System.Data.Common;
using System.Runtime.CompilerServices;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace DailyChallenges.Data;

/// <summary>
/// Caps the SQLite WAL file. Without a limit the file keeps the size of its largest burst of writes forever
/// (113 MB seen on a dev database); with it, SQLite truncates the file to the limit after each checkpoint.
/// The pragma belongs to the native connection, which the pool reuses across opens, so it is sent once per
/// native connection: a pooled re-open (every EF query opens one) costs a table lookup, not a SQL command.
/// </summary>
public sealed class JournalSizeLimitInterceptor : DbConnectionInterceptor
{
    public const long LimitBytes = 64L * 1024 * 1024;

    private static readonly string SetLimit = $"PRAGMA journal_size_limit = {LimitBytes};";

    /// <summary>Native connections that already have the limit; entries go away with their connection.</summary>
    private static readonly ConditionalWeakTable<object, object> LimitedConnections = new();
    private static readonly object Limited = new();

    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        if (!NeedsLimit(connection, out var nativeConnection)) return;

        using var command = connection.CreateCommand();
        command.CommandText = SetLimit;
        command.ExecuteNonQuery();
        LimitedConnections.AddOrUpdate(nativeConnection, Limited);
    }

    public override async Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        if (!NeedsLimit(connection, out var nativeConnection)) return;

        await using var command = connection.CreateCommand();
        command.CommandText = SetLimit;
        await command.ExecuteNonQueryAsync(cancellationToken);
        LimitedConnections.AddOrUpdate(nativeConnection, Limited);
    }

    private static bool NeedsLimit(DbConnection connection, out object nativeConnection)
    {
        nativeConnection = (connection as SqliteConnection)?.Handle ?? (object)connection;
        return !LimitedConnections.TryGetValue(nativeConnection, out _);
    }
}
