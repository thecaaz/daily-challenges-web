using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DailyChallenges.Data;
using DailyChallenges.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

using static DailyChallenges.IntegrationTests.Infrastructure.HttpResponseJson;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// An API host on a temporary SQLite file instead of the shared in-memory connection, so concurrent
/// requests each get their own connection (and real BEGIN IMMEDIATE locking), like production.
/// </summary>
public sealed class FileDbApiFactory : ApiFactory
{
    private readonly string _path = Path.Combine(Path.GetTempPath(), $"dc-tests-{Guid.NewGuid():N}.db");

    protected override void ConfigureServices(IServiceCollection services)
    {
        ReplaceDbContext(services, o => o.UseSqlite($"Data Source={_path};Pooling=False"));
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        foreach (var suffix in new[] { "", "-wal", "-shm", "-journal" })
        {
            try { File.Delete(_path + suffix); } catch (IOException) { }
        }
    }
}

public class ConcurrentRegistrationTests : IClassFixture<FileDbApiFactory>
{
    private readonly FileDbApiFactory _factory;

    public ConcurrentRegistrationTests(FileDbApiFactory factory) => _factory = factory;

    private Task<HttpResponseMessage> RegisterAsync(string username) =>
        _factory.CreateClient().PostAsJsonAsync("/api/auth/register", new { username, password = "password-123" });

    /// <summary>
    /// Both races share the fixture's database and the first one needs it empty, so they run in this one test:
    /// of several simultaneous first registrations exactly one becomes admin; of the same name registered in
    /// different cases at once, one wins and the rest get 409.
    /// </summary>
    [Fact]
    public async Task Concurrent_registrations_make_one_admin_and_reject_case_insensitive_duplicates()
    {
        await AssertExactlyOneOfTheFirstRegistrationsBecomesAdminAsync();
        await AssertOnlyOneCaseVariantOfANameWinsAsync();
    }

    private async Task AssertExactlyOneOfTheFirstRegistrationsBecomesAdminAsync()
    {
        var first = await Task.WhenAll(Enumerable.Range(0, 6).Select(i => RegisterAsync($"first{i}")));
        Assert.All(first, r => Assert.Equal(HttpStatusCode.OK, r.StatusCode));
        var admins = 0;
        foreach (var r in first)
        {
            using var doc = JsonDocument.Parse(await r.Content.ReadAsStringAsync());
            if (doc.RootElement.GetProperty("isAdmin").GetBoolean()) admins++;
        }
        Assert.Equal(1, admins);
    }

    private async Task AssertOnlyOneCaseVariantOfANameWinsAsync()
    {
        var racers = await Task.WhenAll(new[] { "Racer", "racer", "RACER", " racer ", "rAcEr" }.Select(RegisterAsync));
        Assert.Single(racers, r => r.StatusCode == HttpStatusCode.OK);
        Assert.Equal(4, racers.Count(r => r.StatusCode == HttpStatusCode.Conflict));

        await _factory.WithDbAsync(async db =>
            Assert.Equal(1, await db.Users.CountAsync(u => u.Username.ToLower() == "racer")));
    }
}

/// <summary>Rate limiting is off in "Testing" by default; this host turns it on with a small limit.</summary>
public sealed class RateLimitedApiFactory : ApiFactory
{
    public const int PermitLimit = 3;
    public const int LoginAttemptsPerClient = 2;
    public const int LoginAttemptsPerUsername = 4;
    public const int RefreshPermitLimit = 2;
    public const int RefreshesPerUser = 2;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("RateLimiting:Auth:Enabled", "true");
        builder.UseSetting("RateLimiting:Auth:PermitLimit", PermitLimit.ToString());
        builder.UseSetting("RateLimiting:Auth:WindowSeconds", "60");
        builder.UseSetting("RateLimiting:Auth:LoginAttemptsPerClient", LoginAttemptsPerClient.ToString());
        builder.UseSetting("RateLimiting:Auth:LoginAttemptsPerUsername", LoginAttemptsPerUsername.ToString());
        builder.UseSetting("RateLimiting:Auth:RefreshPermitLimit", RefreshPermitLimit.ToString());
        builder.UseSetting("RateLimiting:Auth:RefreshesPerUser", RefreshesPerUser.ToString());
    }
}

public class AuthRateLimitTests : IClassFixture<RateLimitedApiFactory>
{
    private readonly RateLimitedApiFactory _factory;

    public AuthRateLimitTests(RateLimitedApiFactory factory) => _factory = factory;

    private Task<HttpResponseMessage> LoginAsync(string clientIp) => LoginAsync(clientIp, $"nobody-{clientIp}");

    private Task<HttpResponseMessage> LoginAsync(string clientIp, string username)
    {
        var req = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
        {
            Content = JsonContent.Create(new { username, password = "wrong-password" })
        };
        req.Headers.Add("X-Forwarded-For", clientIp);
        return _factory.CreateClient().SendAsync(req);
    }

    /// <summary>Uses up the login window of <paramref name="clientIp"/> (each test uses its own IP, as they share the limiter).</summary>
    private async Task ExhaustLoginWindowAsync(string clientIp)
    {
        for (var i = 0; i < RateLimitedApiFactory.PermitLimit; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync(clientIp, $"nobody-{clientIp}-{i}")).StatusCode);
    }

    [Fact]
    public async Task Login_is_limited_per_client_ip_with_429_and_message()
    {
        await ExhaustLoginWindowAsync("203.0.113.10");

        var limited = await LoginAsync("203.0.113.10");

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        using var doc = JsonDocument.Parse(await limited.Content.ReadAsStringAsync());
        Assert.False(string.IsNullOrEmpty(doc.RootElement.GetProperty("message").GetString()));
    }

    [Fact]
    public async Task Register_shares_the_login_window()
    {
        await ExhaustLoginWindowAsync("203.0.113.11");
        var register = new HttpRequestMessage(HttpMethod.Post, "/api/auth/register")
        {
            Content = JsonContent.Create(new { username = "limited-user", password = "password-123" })
        };
        register.Headers.Add("X-Forwarded-For", "203.0.113.11");

        var res = await _factory.CreateClient().SendAsync(register);

        Assert.Equal(HttpStatusCode.TooManyRequests, res.StatusCode);
    }

    /// <summary>The client IP comes from X-Forwarded-For, sent by the trusted proxy.</summary>
    [Fact]
    public async Task Another_client_ip_has_its_own_window()
    {
        await ExhaustLoginWindowAsync("203.0.113.12");

        var otherClient = await LoginAsync("203.0.113.20");

        Assert.Equal(HttpStatusCode.Unauthorized, otherClient.StatusCode);
    }

    [Fact]
    public async Task Endpoints_other_than_auth_are_not_limited()
    {
        await ExhaustLoginWindowAsync("203.0.113.13");

        var res = await _factory.CreateClient().GetAsync("/api/games");

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    [Fact]
    public async Task Ipv6_clients_share_one_window_per_64_prefix()
    {
        await ExhaustLoginWindowAsync("2001:db8:aa:1::1");

        var sameSlash64 = await LoginAsync("2001:db8:aa:1::ffff");
        var otherSlash64 = await LoginAsync("2001:db8:aa:2::1");

        Assert.Equal(HttpStatusCode.TooManyRequests, sameSlash64.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, otherSlash64.StatusCode);
    }

    [Fact]
    public async Task Login_attempts_for_one_username_are_limited_across_client_ips()
    {
        for (var i = 0; i < RateLimitedApiFactory.LoginAttemptsPerUsername; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync($"198.51.100.{i + 1}", "targeted-user")).StatusCode);

        var fromFreshIp = await LoginAsync("198.51.100.200", "TARGETED-user");

        Assert.Equal(HttpStatusCode.TooManyRequests, fromFreshIp.StatusCode);
    }

    [Fact]
    public async Task Attempts_for_one_username_from_one_client_are_limited_without_locking_out_other_clients()
    {
        for (var i = 0; i < RateLimitedApiFactory.LoginAttemptsPerClient; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync("192.0.2.1", "pinned-user")).StatusCode);

        var sameClient = await LoginAsync("192.0.2.1", "pinned-user");
        var otherClient = await LoginAsync("192.0.2.2", "pinned-user");

        Assert.Equal(HttpStatusCode.TooManyRequests, sameClient.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, otherClient.StatusCode);
    }

    /// <summary>Attempts are counted before BCrypt runs, so simultaneous guesses can't all pass the check.</summary>
    [Fact]
    public async Task Concurrent_attempts_cannot_race_past_the_per_client_limit()
    {
        var responses = await Task.WhenAll(Enumerable.Range(0, RateLimitedApiFactory.PermitLimit).Select(_ => LoginAsync("192.0.2.50", "raced-user")));

        Assert.Equal(RateLimitedApiFactory.LoginAttemptsPerClient, responses.Count(r => r.StatusCode == HttpStatusCode.Unauthorized));
        Assert.All(responses.Where(r => r.StatusCode != HttpStatusCode.Unauthorized), r => Assert.Equal(HttpStatusCode.TooManyRequests, r.StatusCode));
    }

    private Task<HttpResponseMessage> RefreshAsync(string clientIp)
    {
        var req = new HttpRequestMessage(HttpMethod.Post, "/api/auth/refresh");
        req.Headers.Add("X-Forwarded-For", clientIp);
        return _factory.CreateClient().SendAsync(req);
    }

    [Fact]
    public async Task Refresh_is_limited_per_client_in_its_own_window()
    {
        for (var i = 0; i < RateLimitedApiFactory.RefreshPermitLimit; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync("203.0.113.30")).StatusCode);

        var limited = await RefreshAsync("203.0.113.30");
        var loginFromSameClient = await LoginAsync("203.0.113.30");
        var otherClient = await RefreshAsync("203.0.113.31");

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, loginFromSameClient.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, otherClient.StatusCode);
    }

    private async Task<HttpResponseMessage> PostFromAsync(string clientIp, string path, object? body = null, string? refreshCookie = null)
    {
        var req = new HttpRequestMessage(HttpMethod.Post, path) { Content = body is null ? null : JsonContent.Create(body) };
        req.Headers.Add("X-Forwarded-For", clientIp);
        if (refreshCookie is not null) req.Headers.Add("Cookie", $"refresh_token={refreshCookie}");
        return await _factory.CreateCookielessClient().SendAsync(req);
    }

    [Fact]
    public async Task Refreshes_of_one_user_are_limited_across_clients_without_consuming_the_token()
    {
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.70", "/api/auth/register", new { username = "refresher", password = "password-123" })).StatusCode);
        var cookie = RefreshCookie.ValueFrom(await PostFromAsync("192.0.2.71", "/api/auth/login", new { username = "refresher", password = "password-123" }))!;
        for (var i = 0; i < RateLimitedApiFactory.RefreshesPerUser; i++)
        {
            var refreshed = await PostFromAsync($"192.0.2.{80 + i}", "/api/auth/refresh", refreshCookie: cookie);
            Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
            cookie = RefreshCookie.ValueFrom(refreshed)!;
        }

        var limited = await PostFromAsync("192.0.2.90", "/api/auth/refresh", refreshCookie: cookie);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.Null(RefreshCookie.ValueFrom(limited));
        var limitedJti = new JwtSecurityTokenHandler().ReadJwtToken(cookie).Id;
        Assert.False(await _factory.QueryDbAsync(db => db.RevokedRefreshTokens.AnyAsync(t => t.Jti == limitedJti)));
    }

    private async Task<HttpResponseMessage> LoginFromAsync(string clientIp, string username, string password, string? knownDeviceCookie = null)
    {
        var req = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login") { Content = JsonContent.Create(new { username, password }) };
        req.Headers.Add("X-Forwarded-For", clientIp);
        if (knownDeviceCookie is not null) req.Headers.Add("Cookie", $"known_device={knownDeviceCookie}");
        return await _factory.CreateCookielessClient().SendAsync(req);
    }

    private static string? KnownDeviceCookieFrom(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Set-Cookie", out var cookies)
            ? cookies.Where(c => c.StartsWith("known_device=", StringComparison.Ordinal)).Select(c => c["known_device=".Length..].Split(';')[0]).FirstOrDefault()
            : null;

    [Fact]
    public async Task A_browser_the_user_logged_in_from_is_not_locked_out_by_guesses_from_other_addresses()
    {
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.100", "/api/auth/register", new { username = "known-user", password = "password-123" })).StatusCode);
        var firstLogin = await LoginFromAsync("192.0.2.101", "known-user", "password-123");
        var knownDevice = KnownDeviceCookieFrom(firstLogin);
        Assert.NotNull(knownDevice);
        for (var i = 1; i < RateLimitedApiFactory.LoginAttemptsPerUsername; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginFromAsync($"198.51.100.{60 + i}", "known-user", "wrong-guess")).StatusCode);

        var newBrowser = await LoginFromAsync("192.0.2.102", "known-user", "password-123");
        var knownBrowser = await LoginFromAsync("192.0.2.103", "known-user", "password-123", knownDevice);
        var forgedDevice = await LoginFromAsync("192.0.2.104", "known-user", "password-123", knownDevice![..^1] + (knownDevice[^1] == '0' ? '1' : '0'));

        Assert.Equal(HttpStatusCode.TooManyRequests, newBrowser.StatusCode);
        Assert.Equal(HttpStatusCode.OK, knownBrowser.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, forgedDevice.StatusCode);
    }

    [Fact]
    public async Task Replaying_a_logged_out_refresh_token_does_not_use_up_the_owners_refresh_budget()
    {
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.110", "/api/auth/register", new { username = "logged-out-replay", password = "password-123" })).StatusCode);
        var loggedOut = RefreshCookie.ValueFrom(await LoginFromAsync("192.0.2.111", "logged-out-replay", "password-123"))!;
        var stillActive = RefreshCookie.ValueFrom(await LoginFromAsync("192.0.2.112", "logged-out-replay", "password-123"))!;
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.111", "/api/auth/logout", refreshCookie: loggedOut)).StatusCode);

        for (var i = 0; i <= RateLimitedApiFactory.RefreshesPerUser; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await PostFromAsync($"192.0.2.{120 + i}", "/api/auth/refresh", refreshCookie: loggedOut)).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.130", "/api/auth/refresh", refreshCookie: stillActive)).StatusCode);
    }

    /// <summary>
    /// The copied cookie's own budget (the per-client size) runs out however many addresses use it. After the password change the old
    /// cookie no longer counts as a known device, so its spent budget no longer applies to the login that uses it.
    /// </summary>
    [Fact]
    public async Task A_known_device_cookie_ends_with_a_password_change_and_cannot_be_multiplied_across_addresses()
    {
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.140", "/api/auth/register", new { username = "device-owner", password = "password-123" })).StatusCode);
        var login = await LoginFromAsync("192.0.2.141", "device-owner", "password-123");
        var device = KnownDeviceCookieFrom(login)!;

        var guessesWithCopiedCookie = new List<HttpStatusCode>();
        for (var i = 0; i <= RateLimitedApiFactory.LoginAttemptsPerClient; i++)
            guessesWithCopiedCookie.Add((await LoginFromAsync($"198.51.100.{150 + i}", "device-owner", "wrong-guess", device)).StatusCode);

        Assert.Equal([.. Enumerable.Repeat(HttpStatusCode.Unauthorized, RateLimitedApiFactory.LoginAttemptsPerClient), HttpStatusCode.TooManyRequests], guessesWithCopiedCookie);

        var accessToken = (await ReadJsonAsync(login)).GetProperty("accessToken").GetString();
        var change = new HttpRequestMessage(HttpMethod.Post, "/api/auth/password") { Content = JsonContent.Create(new { currentPassword = "password-123", newPassword = "password-456" }) };
        change.Headers.Add("X-Forwarded-For", "192.0.2.142");
        change.Headers.Authorization = new("Bearer", accessToken);
        var changed = await _factory.CreateCookielessClient().SendAsync(change);
        Assert.Equal(HttpStatusCode.OK, changed.StatusCode);
        var renewed = KnownDeviceCookieFrom(changed)!;
        Assert.NotEqual(device, renewed);
        var withStaleCookie = await LoginFromAsync("192.0.2.143", "device-owner", "password-456", device);
        Assert.Equal(HttpStatusCode.OK, withStaleCookie.StatusCode);
        Assert.NotEqual(device, KnownDeviceCookieFrom(withStaleCookie));
    }

    [Fact]
    public async Task Logout_keeps_the_known_device_cookie()
    {
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.160", "/api/auth/register", new { username = "keeps-device", password = "password-123" })).StatusCode);
        var session = RefreshCookie.ValueFrom(await LoginFromAsync("192.0.2.161", "keeps-device", "password-123"))!;

        var res = await PostFromAsync("192.0.2.161", "/api/auth/logout", refreshCookie: session);

        Assert.NotNull(RefreshCookie.AllSetCookieHeadersFrom(res).FirstOrDefault());
        Assert.DoesNotContain(res.Headers.GetValues("Set-Cookie"), c => c.StartsWith("known_device=", StringComparison.Ordinal));
    }

    /// <summary>The neighbour's guesses use up this address's attempts for the username, not the known browser's.</summary>
    [Fact]
    public async Task Others_behind_the_same_address_cannot_use_up_a_known_browsers_logins()
    {
        Assert.Equal(HttpStatusCode.OK, (await PostFromAsync("192.0.2.170", "/api/auth/register", new { username = "shared-nat", password = "password-123" })).StatusCode);
        var device = KnownDeviceCookieFrom(await LoginFromAsync("192.0.2.171", "shared-nat", "password-123"))!;
        for (var i = 0; i < RateLimitedApiFactory.LoginAttemptsPerClient; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginFromAsync("192.0.2.172", "shared-nat", "wrong-guess")).StatusCode);

        var ownerWithCookie = await LoginFromAsync("192.0.2.172", "shared-nat", "password-123", device);

        Assert.Equal(HttpStatusCode.OK, ownerWithCookie.StatusCode);
    }
}
