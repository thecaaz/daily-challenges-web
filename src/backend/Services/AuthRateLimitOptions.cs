namespace DailyChallenges.Services;

/// <summary>
/// Fixed-window, per-client limits for the auth endpoints (IPv6 clients per /64), plus per-username login attempt
/// limits (see LoginAttemptLimiter). Config section "RateLimiting:Auth".
/// </summary>
public sealed class AuthRateLimitOptions
{
    public const string SectionName = "RateLimiting:Auth";
    public const string PolicyName = "auth";
    public const string RefreshPolicyName = "auth-refresh";

    /// <summary>When null: enabled everywhere except the "Testing" environment.</summary>
    public bool? Enabled { get; set; }

    /// <summary>Requests allowed per client IP per window.</summary>
    public int PermitLimit { get; set; } = 10;

    /// <summary>Length of one fixed window, in seconds.</summary>
    public int WindowSeconds { get; set; } = 60;

    /// <summary>
    /// Session refreshes allowed per client per <see cref="WindowSeconds"/>. Every refresh stores a revocation row
    /// for the refresh token's remaining lifetime, so unthrottled refreshing would grow the database without bound.
    /// Generous, because a failed refresh logs the user out and many users can share one address.
    /// </summary>
    public int RefreshPermitLimit { get; set; } = 60;

    /// <summary>Session refreshes allowed per user per minute, from all clients together (see SessionRefreshLimiter).</summary>
    public int RefreshesPerUser { get; set; } = 20;

    /// <summary>Login attempts allowed per username from one client per login-attempt window.</summary>
    public int LoginAttemptsPerClient { get; set; } = 10;

    /// <summary>Login attempts allowed per username from all clients together per login-attempt window.</summary>
    public int LoginAttemptsPerUsername { get; set; } = 100;

    /// <summary>Length of one login-attempt window, in minutes.</summary>
    public int LoginAttemptWindowMinutes { get; set; } = 15;

    public bool IsEnabledIn(IHostEnvironment environment) => Enabled ?? !environment.IsEnvironment(TestingEnvironment);

    private const string TestingEnvironment = "Testing";
}
