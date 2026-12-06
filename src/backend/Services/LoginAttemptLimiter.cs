using System.Net;
using System.Threading.RateLimiting;
using Microsoft.Extensions.Options;

namespace DailyChallenges.Services;

/// <summary>
/// Password-guessing guard on top of the per-client request limit. Every attempt, failed or not, is counted before
/// the password is checked, so concurrent guesses can't slip past while BCrypt runs. Per window, a username allows
/// <see cref="AuthRateLimitOptions.LoginAttemptsPerClient"/> attempts from one client and
/// <see cref="AuthRateLimitOptions.LoginAttemptsPerUsername"/> from all clients together. The per-client limit is
/// the tight one, so nobody can lock a user out from a single address; the per-username ceiling stops guesses
/// spread over many addresses. A browser the user has logged in from before (<see cref="KnownDeviceCookie"/>) gets a
/// budget of its own instead of the shared ceiling, the size of the per-client limit, so others can't lock the user
/// out of it, and a copied cookie (e.g. from a shared computer) adds no more than that many guesses per window,
/// however many addresses it is used from. Unknown usernames are counted the same
/// way, so a refusal reveals nothing.
/// Enabled and disabled together with the per-client request limit.
/// </summary>
public sealed class LoginAttemptLimiter : IDisposable
{
    private const int MinWindowMinutes = 1;
    private const int MaxUsernameKeyLength = 64;

    private readonly bool _isEnabled;
    private readonly PartitionedRateLimiter<string> _perClient;
    private readonly PartitionedRateLimiter<string> _perUsername;

    public LoginAttemptLimiter(IOptions<AuthRateLimitOptions> options, IHostEnvironment environment)
    {
        var settings = options.Value;
        var window = TimeSpan.FromMinutes(Math.Max(MinWindowMinutes, settings.LoginAttemptWindowMinutes));
        _isEnabled = settings.IsEnabledIn(environment);
        _perClient = FixedWindowPartitions.Create(settings.LoginAttemptsPerClient, window);
        _perUsername = FixedWindowPartitions.Create(settings.LoginAttemptsPerUsername, window);
    }

    /// <summary>Counts an attempt for <paramref name="username"/> from <paramref name="client"/>; false when over a limit.</summary>
    public bool TryStartAttempt(string username, IPAddress? client)
    {
        if (!_isEnabled) return true;

        var name = UsernameKeyFor(username);
        if (!TryAcquirePerClient(name, client)) return false;
        using var usernameLease = _perUsername.AttemptAcquire(name);
        return usernameLease.IsAcquired;
    }

    /// <summary>
    /// Like <see cref="TryStartAttempt"/>, from a known browser: only its own budget counts, not the per-client or
    /// per-username ones, so nobody else (not even someone behind the same address) can use it up.
    /// </summary>
    public bool TryStartAttemptFromKnownDevice(string deviceId)
    {
        if (!_isEnabled) return true;

        using var deviceLease = _perClient.AttemptAcquire($"device|{deviceId}");
        return deviceLease.IsAcquired;
    }

    private bool TryAcquirePerClient(string name, IPAddress? client)
    {
        using var clientLease = _perClient.AttemptAcquire($"{name}|{ClientAddressPartition.KeyFor(client)}");
        return clientLease.IsAcquired;
    }

    public void Dispose()
    {
        _perClient.Dispose();
        _perUsername.Dispose();
    }

    /// <summary>Longer names can't be registered anyway; truncating keeps oversized input from bloating memory.</summary>
    private static string UsernameKeyFor(string username) =>
        (username.Length > MaxUsernameKeyLength ? username[..MaxUsernameKeyLength] : username).ToLowerInvariant();
}
