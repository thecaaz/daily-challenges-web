using System.Net.Http.Json;
using DailyChallenges.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Hosting;

namespace DailyChallenges.IntegrationTests;

public sealed class PrefixedApiFactory : ApiFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("Jwt:RefreshCookiePath", "/backend/api/auth");
    }
}

/// <summary>Behind a path prefix (BACKEND_URL with a path), the refresh cookie must use the path the browser sees.</summary>
public class RefreshCookiePathTests(PrefixedApiFactory factory) : IClassFixture<PrefixedApiFactory>
{
    [Fact]
    public async Task The_refresh_cookie_uses_the_configured_path()
    {
        await factory.CreateClient().PostAsJsonAsync("/api/auth/register", new { username = "prefixed", password = "password-123" });

        var login = await factory.CreateCookielessClient().PostAsJsonAsync("/api/auth/login", new { username = "prefixed", password = "password-123" });

        var cookies = RefreshCookie.AllSetCookieHeadersFrom(login).Select(c => c.ToLowerInvariant()).ToList();
        Assert.Contains(cookies, c => !c.StartsWith("refresh_token=;") && c.Contains("; path=/backend/api/auth;"));
        Assert.Contains(cookies, c => c.StartsWith("refresh_token=;") && c.Contains("; path=/;"));
    }
}
