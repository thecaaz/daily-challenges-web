using System.Globalization;
using System.Security.Cryptography;

namespace DailyChallenges.DbMove;

/// <summary>
/// One text form per value, so a value read from SQLite and the same value read back from Postgres compare equal.
/// The SQLite side is built from the stored value directly, not through <see cref="SqliteValues"/>: a mistake in the
/// conversion the copy uses then shows up as a difference instead of being repeated on both sides.
/// Timestamps compare at microseconds, the precision of Postgres (SQLite kept 100 ns ticks); binary data compares by
/// its SHA-256 hash.
/// </summary>
public static class Fingerprint
{
    private const string Null = "<null>";
    private const string TimestampFormat = "yyyy-MM-dd HH:mm:ss.ffffff";
    private const int PostgresFractionDigits = 6;

    public static string OfSqlite(object? value, Column column)
    {
        if (value is null) return Null;

        return column.Type switch
        {
            "timestamptz" => SqliteTimestamp((string)value),
            "bool" => Convert.ToInt64(value, CultureInfo.InvariantCulture) switch { 0 => "false", 1 => "true", var other => $"<invalid {other}>" },
            "bytea" => Hash((byte[])value),
            "float8" => Convert.ToDouble(value, CultureInfo.InvariantCulture).ToString("R", CultureInfo.InvariantCulture),
            "interval" => TimeSpan.Parse((string)value, CultureInfo.InvariantCulture).ToString("c", CultureInfo.InvariantCulture),
            _ => Convert.ToString(value, CultureInfo.InvariantCulture) ?? Null,
        };
    }

    public static string OfPostgres(object? value) => value switch
    {
        null or DBNull => Null,
        DateTime timestamp => timestamp.ToUniversalTime().ToString(TimestampFormat, CultureInfo.InvariantCulture),
        bool flag => flag ? "true" : "false",
        byte[] bytes => Hash(bytes),
        double number => number.ToString("R", CultureInfo.InvariantCulture),
        TimeSpan span => span.ToString("c", CultureInfo.InvariantCulture),
        _ => Convert.ToString(value, CultureInfo.InvariantCulture) ?? Null,
    };

    /// <summary>"2026-12-04 10:05:49.7562301" becomes "2026-12-04 10:05:49.756230": the digits Postgres keeps.</summary>
    private static string SqliteTimestamp(string text)
    {
        var parts = text.Split('.', 2);
        var fraction = parts.Length == 2 ? parts[1] : string.Empty;
        var microseconds = fraction.PadRight(PostgresFractionDigits, '0')[..PostgresFractionDigits];
        return $"{parts[0]}.{microseconds}";
    }

    private static string Hash(byte[] bytes) => $"sha256:{Convert.ToHexStringLower(SHA256.HashData(bytes))}";
}
