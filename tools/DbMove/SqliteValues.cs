using System.Globalization;
using NpgsqlTypes;

namespace DailyChallenges.DbMove;

/// <summary>
/// Converts a value as SQLite stores it (EF Core's SQLite formats: integers, REAL, TEXT, BLOB) into the value the
/// Postgres column takes. Every column type of the schema is listed; an unknown one stops the copy instead of guessing.
/// </summary>
public static class SqliteValues
{
    /// <summary>EF Core writes DateTime to SQLite as "yyyy-MM-dd HH:mm:ss" plus up to seven fractional digits.</summary>
    private static readonly string[] TimestampFormats = ["yyyy-MM-dd HH:mm:ss", "yyyy-MM-dd HH:mm:ss.FFFFFFF"];

    public static NpgsqlDbType DbType(Column column) => column.Type switch
    {
        "int4" => NpgsqlDbType.Integer,
        "int8" => NpgsqlDbType.Bigint,
        "bool" => NpgsqlDbType.Boolean,
        "float8" => NpgsqlDbType.Double,
        "text" => NpgsqlDbType.Text,
        "varchar" => NpgsqlDbType.Varchar,
        "citext" => NpgsqlDbType.Citext,
        "bytea" => NpgsqlDbType.Bytea,
        "timestamptz" => NpgsqlDbType.TimestampTz,
        "interval" => NpgsqlDbType.Interval,
        _ => throw new NotSupportedException($"Column {column.Name} has type {column.Type}, which the copy does not handle yet."),
    };

    /// <summary>Null stays null. Timestamps are UTC, as the 1.x releases stored them.</summary>
    public static object? ToPostgres(object? value, Column column)
    {
        if (value is null) return null;

        return column.Type switch
        {
            "int4" => Convert.ToInt32(value, CultureInfo.InvariantCulture),
            "int8" => Convert.ToInt64(value, CultureInfo.InvariantCulture),
            "bool" => ToBoolean(value, column),
            "float8" => Convert.ToDouble(value, CultureInfo.InvariantCulture),
            "text" or "varchar" or "citext" => Convert.ToString(value, CultureInfo.InvariantCulture),
            "bytea" => (byte[])value,
            "timestamptz" => ToUtcTimestamp(value, column),
            "interval" => TimeSpan.Parse((string)value, CultureInfo.InvariantCulture),
            _ => throw new NotSupportedException($"Column {column.Name} has type {column.Type}, which the copy does not handle yet."),
        };
    }

    private static bool ToBoolean(object value, Column column) => Convert.ToInt64(value, CultureInfo.InvariantCulture) switch
    {
        0 => false,
        1 => true,
        _ => throw new FormatException($"Column {column.Name} holds a boolean that is neither 0 nor 1."),
    };

    private static DateTime ToUtcTimestamp(object value, Column column)
    {
        if (value is string text && DateTime.TryParseExact(text, TimestampFormats, CultureInfo.InvariantCulture,
                DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var parsed))
            return parsed;

        throw new FormatException($"Column {column.Name} holds a timestamp that is not in EF Core's SQLite format.");
    }
}
