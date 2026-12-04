using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.Extensions.Options;

namespace DailyChallenges.Services;

/// <summary>
/// Per-user limit on session refreshes (<see cref="AuthRateLimitOptions.RefreshesPerUser"/> per minute), on top of
/// the per-client one. Every refresh stores a revocation row for the old token's remaining lifetime, so one account
/// refreshing from many addresses would otherwise grow the database as fast as those addresses allow. Counted only
/// for valid refresh tokens, so nobody can use up another user's budget. Enabled together with the other auth limits.
/// </summary>
public sealed class SessionRefreshLimiter : IDisposable
{
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    private readonly bool _isEnabled;
    private readonly PartitionedRateLimiter<string> _perUser;

    public SessionRefreshLimiter(IOptions<AuthRateLimitOptions> options, IHostEnvironment environment)
    {
        _isEnabled = options.Value.IsEnabledIn(environment);
        _perUser = FixedWindowPartitions.Create(options.Value.RefreshesPerUser, Window);
    }

    public bool TryStartRefresh(int userId)
    {
        if (!_isEnabled) return true;
        using var lease = _perUser.AttemptAcquire(userId.ToString(CultureInfo.InvariantCulture));
        return lease.IsAcquired;
    }

    public void Dispose() => _perUser.Dispose();
}
