using System.Diagnostics.CodeAnalysis;

namespace DailyChallenges.Services;

/// <summary>
/// The refresh token travels only in this HttpOnly, SameSite=Strict cookie (Secure everywhere except
/// Development), scoped to <see cref="Path"/> so it goes only to the auth endpoints, not with every API call
/// or page load. The access token is never a cookie; clients send it as a Bearer header.
/// </summary>
public sealed class RefreshTokenCookie(IWebHostEnvironment environment)
{
    public const string Name = "refresh_token";
    public const string Path = "/api/auth";

    /// <summary>Where the cookie lived before it was scoped; writing or deleting the cookie also expires that one.</summary>
    private const string LegacyPath = "/";

    public bool TryRead(HttpRequest request, [NotNullWhen(true)] out string? token) =>
        request.Cookies.TryGetValue(Name, out token);

    public void Write(HttpResponse response, IssuedToken token)
    {
        ExpireLegacyCookie(response);
        response.Cookies.Append(Name, token.Value, BuildOptions(Path, token.ExpiresAt));
    }

    public void Delete(HttpResponse response)
    {
        ExpireLegacyCookie(response);
        response.Cookies.Delete(Name, BuildOptions(Path, expires: null));
    }

    /// <summary>
    /// Must run before the scoped cookie is set: Cookies.Delete drops earlier Set-Cookie headers of the same name
    /// whose text contains "path=/", which the scoped one's "path=/api/auth" does.
    /// </summary>
    private void ExpireLegacyCookie(HttpResponse response) =>
        response.Cookies.Delete(Name, BuildOptions(LegacyPath, expires: null));

    private CookieOptions BuildOptions(string path, DateTimeOffset? expires) => new()
    {
        HttpOnly = true,
        Secure = !environment.IsDevelopment(),
        SameSite = SameSiteMode.Strict,
        Path = path,
        Expires = expires
    };
}
