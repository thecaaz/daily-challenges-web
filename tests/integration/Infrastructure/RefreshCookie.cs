namespace DailyChallenges.IntegrationTests.Infrastructure;

/// <summary>
/// Reads the <c>refresh_token</c> cookie the auth endpoints set on path /api/auth (they also expire the
/// cookie's former path=/ copy, which these helpers skip).
/// </summary>
public static class RefreshCookie
{
    private const string Prefix = "refresh_token=";
    private const string ScopedPath = "path=/api/auth";

    /// <summary>The refresh_token value from a response's Set-Cookie header (null when absent or cleared).</summary>
    public static string? ValueFrom(HttpResponseMessage response)
    {
        var cookie = ScopedCookies(response).FirstOrDefault();
        if (cookie is null) return null;
        var value = cookie[Prefix.Length..].Split(';')[0];
        return string.IsNullOrEmpty(value) ? null : value;
    }

    /// <summary>The whole refresh_token Set-Cookie header on /api/auth, attributes included.</summary>
    public static string SetCookieHeaderFrom(HttpResponseMessage response) => ScopedCookies(response).Single();

    /// <summary>Every refresh_token Set-Cookie header, the expired legacy one included.</summary>
    public static IEnumerable<string> AllSetCookieHeadersFrom(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Set-Cookie", out var cookies)
            ? cookies.Where(c => c.StartsWith(Prefix, StringComparison.Ordinal))
            : [];

    private static IEnumerable<string> ScopedCookies(HttpResponseMessage response) =>
        AllSetCookieHeadersFrom(response).Where(c => c.Contains(ScopedPath, StringComparison.OrdinalIgnoreCase));
}
