namespace DailyChallenges.Services;

/// <summary>
/// Fixed-window, per-client limit for /api/auth/login and /api/auth/register (IPv6 clients per /64), plus a
/// per-username limit on failed logins (config section "RateLimiting:Auth").
/// </summary>
public sealed class AuthRateLimitOptions
{
    public const string SectionName = "RateLimiting:Auth";
    public const string PolicyName = "auth";

    /// <summary>When null: enabled everywhere except the "Testing" environment.</summary>
    public bool? Enabled { get; set; }

    /// <summary>Requests allowed per client IP per window.</summary>
    public int PermitLimit { get; set; } = 10;

    /// <summary>Length of one fixed window, in seconds.</summary>
    public int WindowSeconds { get; set; } = 60;

    /// <summary>Failed logins allowed per username (from any client) per failed-login window.</summary>
    public int FailedLoginLimit { get; set; } = 10;

    /// <summary>Length of one failed-login window, in minutes.</summary>
    public int FailedLoginWindowMinutes { get; set; } = 15;

    public bool IsEnabledIn(IHostEnvironment environment) => Enabled ?? !environment.IsEnvironment(TestingEnvironment);

    private const string TestingEnvironment = "Testing";
}
