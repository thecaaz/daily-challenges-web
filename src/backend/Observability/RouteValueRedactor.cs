using System.Diagnostics;
using OpenTelemetry;

namespace DailyChallenges.Observability;

/// <summary>
/// Hides the values in the path of routes whose ids lead to a person: users, friends, leagues (and a league
/// invite token), and single submissions and notifications, which belong to one user. A request span on one
/// of these routes keeps the route template as its path (<c>/api/users/{id}/profile</c> instead of
/// <c>/api/users/9/profile</c>) and loses its query string. Every other route keeps its values,
/// so game ids stay searchable. A blocklist: a new route whose ids lead to a person belongs here.
/// </summary>
public sealed class RouteValueRedactor : BaseProcessor<Activity>
{
    private const string RouteTag = "http.route";
    private const string PathTag = "url.path";
    private const string QueryTag = "url.query";

    private static readonly string[] HiddenRoutePrefixes = [
        "api/users/", "api/admin/users/", "api/friends/", "api/leagues/", "api/submissions/{id}", "api/notifications/{id}",
    ];

    public override void OnEnd(Activity activity)
    {
        if (activity.GetTagItem(RouteTag) is not string route || !HidesValuesOf(route)) return;

        activity.SetTag(PathTag, "/" + route);
        activity.SetTag(QueryTag, null);
    }

    public static bool HidesValuesOf(string route) =>
        HiddenRoutePrefixes.Any(prefix => route.TrimStart('/').StartsWith(prefix, StringComparison.OrdinalIgnoreCase));
}
