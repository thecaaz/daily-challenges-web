using System.Diagnostics;
using System.Text.RegularExpressions;

namespace DailyChallenges.Observability;

/// <summary>
/// Names a query span by its operation and main table ("SELECT Favorites", "INSERT Submissions"), so Tempo's
/// span metrics tell the queries apart. The instrumentation's own summary does not recognise EF Core's
/// double-quoted SQLite identifiers and says only "SELECT". The summary never contains values: only the
/// first statement's keyword and the table its FROM, INTO or UPDATE names.
/// </summary>
public static partial class QuerySummary
{
    public const string SummaryTag = "db.query.summary";

    public static void Apply(Activity span, string? sql)
    {
        if (For(sql) is not string summary) return;

        span.DisplayName = summary;
        span.SetTag(SummaryTag, summary);
    }

    /// <returns>Null when the text has no recognisable statement.</returns>
    public static string? For(string? sql)
    {
        if (string.IsNullOrWhiteSpace(sql)) return null;

        var operation = Operation().Match(sql);
        if (!operation.Success) return null;

        var keyword = operation.Groups["keyword"].Value.ToUpperInvariant();
        var table = MainTable(keyword).Match(sql, operation.Index);
        return table.Success ? $"{keyword} {table.Groups["table"].Value}" : keyword;
    }

    private static Regex MainTable(string keyword) => keyword switch
    {
        "INSERT" => IntoTable(),
        "UPDATE" => UpdatedTable(),
        _ => FromTable(),
    };

    [GeneratedRegex(@"^\s*(?<keyword>SELECT|INSERT|UPDATE|DELETE|WITH|PRAGMA|CREATE|ALTER|DROP|VACUUM)\b", RegexOptions.IgnoreCase)]
    private static partial Regex Operation();

    [GeneratedRegex(@"\bFROM\s+[""`\[]?(?<table>\w+)", RegexOptions.IgnoreCase)]
    private static partial Regex FromTable();

    [GeneratedRegex(@"\bINTO\s+[""`\[]?(?<table>\w+)", RegexOptions.IgnoreCase)]
    private static partial Regex IntoTable();

    [GeneratedRegex(@"\bUPDATE\s+[""`\[]?(?<table>\w+)", RegexOptions.IgnoreCase)]
    private static partial Regex UpdatedTable();
}
