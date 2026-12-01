using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace DailyChallenges.Data;

/// <summary>
/// Caps the SQLite WAL file. Without a limit the file keeps the size of its largest burst of writes forever
/// (113 MB seen on a dev database); with it, SQLite truncates the file to the limit after each checkpoint.
/// The pragma is per connection, so it is set whenever one is opened.
/// </summary>
public sealed class JournalSizeLimitInterceptor : DbConnectionInterceptor
{
    public const long LimitBytes = 64L * 1024 * 1024;

    private static readonly string SetLimit = $"PRAGMA journal_size_limit = {LimitBytes};";

    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData) =>
        ApplyLimit(connection);

    public override async Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = SetLimit;
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static void ApplyLimit(DbConnection connection)
    {
        using var command = connection.CreateCommand();
        command.CommandText = SetLimit;
        command.ExecuteNonQuery();
    }
}
