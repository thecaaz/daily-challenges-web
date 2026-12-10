using DailyChallenges.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace DailyChallenges.Data;

/// <summary>
/// Re-derives Users.Level from Users.TotalXp with the configured level curve. Runs at startup after
/// Migrate(): data migrations can change TotalXp in SQL but cannot evaluate the curve, and a change to the
/// configured curve moves levels too. A no-op when every level is already correct.
/// </summary>
public static class UserLevelSync
{
    public static int Run(AppDbContext db, LevelCalculator levels, ILogger logger)
    {
        var users = db.Users.AsNoTracking().Select(u => new { u.Id, u.TotalXp, u.Level }).ToList();
        var fixedCount = 0;
        foreach (var user in users)
        {
            var level = levels.GetLevelFromTotalXp(user.TotalXp);
            if (level == user.Level) continue;
            var id = user.Id;
            db.Users.Where(x => x.Id == id).ExecuteUpdate(set => set.SetProperty(x => x.Level, level));
            fixedCount++;
        }

        if (fixedCount > 0)
            logger.LogWarning("Re-derived Level from TotalXp for {Count} user(s).", fixedCount);
        return fixedCount;
    }
}
