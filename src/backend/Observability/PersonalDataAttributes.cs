namespace DailyChallenges.Observability;

/// <summary>
/// Attribute names that identify a person, matched case-insensitively: OpenTelemetry's client, peer and
/// user attributes, SQL parameter values, and the names this codebase uses in log templates. It is the
/// safety net behind the log lines and the route blocklist (<see cref="RouteValueRedactor"/>): telemetry
/// must not carry personal data, so whatever slips through them is dropped before export.
/// </summary>
public static class PersonalDataAttributes
{
    private const string QueryParameterPrefix = "db.query.parameter.";

    private static readonly HashSet<string> Names = new(StringComparer.OrdinalIgnoreCase)
    {
        "client.address", "client.port", "network.peer.address", "network.peer.port",
        "enduser.id", "enduser.pseudo.id", "user.id", "user.name", "user.full_name", "user.email", "user.hash",
        "UserId", "Username", "Email", "AdminId", "AdminUserId", "RequestingAdminId", "TargetUserId",
        "FriendId", "OpponentId", "MemberId", "NewOwnerId", "Winner", "WinnerName", "WinnerUserId", "Jti",
    };

    public static bool IsPersonal(string name) =>
        Names.Contains(name) || name.StartsWith(QueryParameterPrefix, StringComparison.OrdinalIgnoreCase);
}
