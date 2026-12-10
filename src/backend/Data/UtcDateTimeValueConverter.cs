using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace DailyChallenges.Data;

/// <summary>
/// All timestamps are UTC. Npgsql writes a DateTime to <c>timestamptz</c> only when its Kind is Utc, but dates built
/// from parts (scoring days, <c>.Date</c> of a parsed value) are Unspecified. Those are relabelled as UTC without
/// shifting the clock; calling ToUniversalTime would treat them as server-local time.
/// </summary>
public sealed class UtcDateTimeValueConverter() : ValueConverter<DateTime, DateTime>(
    value => AsUtc(value),
    value => AsUtc(value))
{
    public static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);
}
