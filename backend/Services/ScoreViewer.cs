using System.Security.Claims;

namespace DailyChallenges.Services;

/// <summary>
/// Who is asking to see scores: a signed-in user, or nobody. Being an admin does not matter here;
/// admins moderate the current day through the unfiltered admin endpoint instead.
/// </summary>
public sealed record ScoreViewer(int? UserId)
{
    public static ScoreViewer From(ClaimsPrincipal? user) => new(user.GetUserId());
}
