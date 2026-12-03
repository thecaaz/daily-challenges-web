namespace DailyChallenges.Services;

/// <summary>JWT signing and lifetime settings (config section "Jwt").</summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 30;
    public int RefreshExpiresDays { get; set; } = 7;

    /// <summary>
    /// The URL path the browser sends the refresh cookie to: where the auth endpoints are as the browser sees them.
    /// Change it when the API is served under a path prefix (e.g. BACKEND_URL https://host/backend needs
    /// "/backend/api/auth").
    /// </summary>
    public string RefreshCookiePath { get; set; } = RefreshTokenCookie.DefaultPath;
}
