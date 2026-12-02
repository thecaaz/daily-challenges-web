using System.Threading.RateLimiting;
using Microsoft.Extensions.Options;

namespace DailyChallenges.Services;

/// <summary>
/// Per-username brute-force guard, which the per-IP limit cannot give against guesses spread over many
/// addresses: failed logins are counted per username across all clients, and once
/// <see cref="AuthRateLimitOptions.FailedLoginLimit"/> fail within the window the username is locked until the
/// window ends. Unknown usernames are counted the same way, so a lock does not reveal which usernames exist.
/// Enabled and disabled together with the per-IP limit.
/// </summary>
public sealed class FailedLoginLimiter : IDisposable
{
    private const int MinFailedLoginLimit = 1;
    private const int MinWindowMinutes = 1;
    private const int MaxKeyLength = 64;

    private readonly bool _isEnabled;
    private readonly PartitionedRateLimiter<string> _failures;

    public FailedLoginLimiter(IOptions<AuthRateLimitOptions> options, IHostEnvironment environment)
    {
        var settings = options.Value;
        _isEnabled = settings.IsEnabledIn(environment);
        _failures = PartitionedRateLimiter.Create<string, string>(username =>
            RateLimitPartition.GetFixedWindowLimiter(username, _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = Math.Max(MinFailedLoginLimit, settings.FailedLoginLimit),
                Window = TimeSpan.FromMinutes(Math.Max(MinWindowMinutes, settings.FailedLoginWindowMinutes)),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
    }

    public bool IsLockedOut(string username) =>
        _isEnabled && _failures.GetStatistics(KeyFor(username))?.CurrentAvailablePermits == 0;

    public void RecordFailure(string username)
    {
        if (!_isEnabled) return;
        using var lease = _failures.AttemptAcquire(KeyFor(username));
    }

    public void Dispose() => _failures.Dispose();

    /// <summary>Longer names can't be registered anyway; truncating keeps oversized input from bloating memory.</summary>
    private static string KeyFor(string username) =>
        (username.Length > MaxKeyLength ? username[..MaxKeyLength] : username).ToLowerInvariant();
}
