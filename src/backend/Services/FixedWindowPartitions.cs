using System.Threading.RateLimiting;

namespace DailyChallenges.Services;

/// <summary>Fixed-window rate limiters, one per string key, for limits the request-level rate limiter can't key.</summary>
internal static class FixedWindowPartitions
{
    private const int MinPermitLimit = 1;

    public static PartitionedRateLimiter<string> Create(int permitLimit, TimeSpan window) =>
        PartitionedRateLimiter.Create<string, string>(key =>
            RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = Math.Max(MinPermitLimit, permitLimit),
                Window = window,
                QueueLimit = 0,
                AutoReplenishment = true
            }));
}
