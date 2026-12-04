using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;
using DailyChallenges.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using static DailyChallenges.IntegrationTests.Infrastructure.HttpResponseJson;

namespace DailyChallenges.IntegrationTests;

/// <summary>Register / login / refresh / logout through the real pipeline: token types, rotation and revocation.</summary>
public class AuthApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "correct-horse-1";
    private readonly ApiFactory _factory;

    public AuthApiTests(ApiFactory factory) => _factory = factory;

    private HttpClient Client() => _factory.CreateCookielessClient();

    private async Task RegisterAsync(string username, string password = Password)
    {
        var res = await Client().PostAsJsonAsync("/api/auth/register", new { username, password });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    private async Task<(string AccessToken, string RefreshToken, int UserId)> LoginAsync(string username, string password = Password)
    {
        var res = await Client().PostAsJsonAsync("/api/auth/login", new { username, password });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var json = await ReadJsonAsync(res);
        var refresh = RefreshCookie.ValueFrom(res);
        Assert.NotNull(refresh);
        return (json.GetProperty("accessToken").GetString()!, refresh!, json.GetProperty("user").GetProperty("id").GetInt32());
    }

    private Task<HttpResponseMessage> RefreshAsync(string refreshToken)
    {
        var req = new HttpRequestMessage(HttpMethod.Post, "/api/auth/refresh");
        req.Headers.Add("Cookie", $"refresh_token={refreshToken}");
        return Client().SendAsync(req);
    }

    private Task<HttpResponseMessage> GetWithBearerAsync(string token, string url = "/api/notifications/unread-count")
    {
        var req = new HttpRequestMessage(HttpMethod.Get, url);
        req.Headers.Authorization = new("Bearer", token);
        return Client().SendAsync(req);
    }

    [Theory]
    [InlineData("ab", Password)]                     // username too short
    [InlineData("abcdefghijklmnopqrstuvwxyz0123456", Password)] // 33 chars
    [InlineData("bad name", Password)]               // space inside
    [InlineData("emoji😀", Password)]                // outside [A-Za-z0-9_.-]
    [InlineData("validname", "short")]               // password too short
    public async Task Register_rejects_invalid_credentials_with_400_message(string username, string password)
    {
        var res = await Client().PostAsJsonAsync("/api/auth/register", new { username, password });

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        Assert.False(string.IsNullOrEmpty((await ReadJsonAsync(res)).GetProperty("message").GetString()));
    }

    [Fact]
    public async Task Register_rejects_password_longer_than_128()
    {
        var res = await Client().PostAsJsonAsync("/api/auth/register", new { username = "longpass", password = new string('x', 129) });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);

        var ok = await Client().PostAsJsonAsync("/api/auth/register", new { username = "longpass", password = new string('x', 128) });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
    }

    [Fact]
    public async Task Register_trims_the_username()
    {
        var res = await Client().PostAsJsonAsync("/api/auth/register", new { username = "  Case.User-1 ", password = Password });

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal("Case.User-1", (await ReadJsonAsync(res)).GetProperty("username").GetString());
    }

    [Fact]
    public async Task Register_rejects_a_username_that_differs_only_in_case()
    {
        await RegisterAsync("Case.User-2");

        var dup = await Client().PostAsJsonAsync("/api/auth/register", new { username = "case.user-2", password = Password });

        Assert.Equal(HttpStatusCode.Conflict, dup.StatusCode);
        Assert.Equal("Username already taken", (await ReadJsonAsync(dup)).GetProperty("message").GetString());
    }

    [Fact]
    public async Task Login_ignores_username_case_and_surrounding_whitespace()
    {
        await RegisterAsync("Case.User-3");

        var (_, _, userId) = await LoginAsync(" CASE.USER-3 ");

        Assert.True(userId > 0);
    }

    [Fact]
    public async Task Login_with_unknown_user_or_wrong_password_is_401()
    {
        await RegisterAsync("login-user");

        var unknown = await Client().PostAsJsonAsync("/api/auth/login", new { username = "nobody-here", password = Password });
        var wrong = await Client().PostAsJsonAsync("/api/auth/login", new { username = "login-user", password = "wrong-password" });

        Assert.Equal(HttpStatusCode.Unauthorized, unknown.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal("Invalid credentials", (await ReadJsonAsync(unknown)).GetProperty("message").GetString());
        Assert.Equal("Invalid credentials", (await ReadJsonAsync(wrong)).GetProperty("message").GetString());
    }

    [Fact]
    public async Task Refresh_token_cannot_be_used_as_bearer_token()
    {
        await RegisterAsync("bearer-user");
        var (access, refresh, _) = await LoginAsync("bearer-user");

        Assert.Equal(HttpStatusCode.OK, (await GetWithBearerAsync(access)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await GetWithBearerAsync(refresh)).StatusCode);
    }

    [Fact]
    public async Task Access_token_cannot_be_used_as_refresh_token()
    {
        await RegisterAsync("access-as-refresh");
        var (access, _, _) = await LoginAsync("access-as-refresh");

        var res = await RefreshAsync(access);

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
        Assert.False(string.IsNullOrEmpty((await ReadJsonAsync(res)).GetProperty("message").GetString()));
    }

    /// <summary>A validly signed token with only the claims tokens had before token_use / tv / jti existed.</summary>
    private string CreatePreUpgradeToken(int userId, string username)
    {
        var jwt = _factory.Services.GetRequiredService<IOptions<JwtOptions>>().Value;
        var claims = new[] { new Claim(ClaimTypes.NameIdentifier, userId.ToString()), new Claim(ClaimTypes.Name, username) };
        var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)), SecurityAlgorithms.HmacSha256);
        return new JwtSecurityTokenHandler().WriteToken(
            new JwtSecurityToken(jwt.Issuer, jwt.Audience, claims, expires: DateTime.UtcNow.AddDays(1), signingCredentials: creds));
    }

    [Fact]
    public async Task Pre_upgrade_tokens_without_token_use_are_rejected()
    {
        await RegisterAsync("legacy-user");
        var (_, _, userId) = await LoginAsync("legacy-user");

        var legacy = CreatePreUpgradeToken(userId, "legacy-user");

        Assert.Equal(HttpStatusCode.Unauthorized, (await GetWithBearerAsync(legacy)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(legacy)).StatusCode);
    }

    [Fact]
    public async Task Refresh_rotates_the_refresh_token_and_issues_a_working_access_token()
    {
        await RegisterAsync("rotate-user");
        var (_, first, _) = await LoginAsync("rotate-user");

        var res = await RefreshAsync(first);

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var second = RefreshCookie.ValueFrom(res);
        Assert.NotNull(second);
        Assert.NotEqual(first, second);
        var newAccess = (await ReadJsonAsync(res)).GetProperty("accessToken").GetString()!;
        Assert.Equal(HttpStatusCode.OK, (await GetWithBearerAsync(newAccess)).StatusCode);
    }

    /// <summary>Registers and logs in <paramref name="username"/>, then refreshes once.</summary>
    private async Task<(string RotatedOut, string Current)> LoginAndRotateAsync(string username)
    {
        await RegisterAsync(username);
        var (_, first, _) = await LoginAsync(username);
        var res = await RefreshAsync(first);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return (first, RefreshCookie.ValueFrom(res)!);
    }

    [Fact]
    public async Task Refresh_with_a_rotated_out_token_is_401()
    {
        var (rotatedOut, _) = await LoginAndRotateAsync("rotated-out-user");

        var replay = await RefreshAsync(rotatedOut);

        Assert.Equal(HttpStatusCode.Unauthorized, replay.StatusCode);
    }

    [Fact]
    public async Task Rotated_in_refresh_token_works_exactly_once()
    {
        var (rotatedOut, current) = await LoginAndRotateAsync("rotated-in-user");
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(rotatedOut)).StatusCode);

        var first = await RefreshAsync(current);
        var second = await RefreshAsync(current);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, second.StatusCode);
    }

    private async Task<HttpResponseMessage> LogoutAsync(string refreshToken)
    {
        var logout = new HttpRequestMessage(HttpMethod.Post, "/api/auth/logout");
        logout.Headers.Add("Cookie", $"refresh_token={refreshToken}");
        var res = await Client().SendAsync(logout);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return res;
    }

    [Fact]
    public async Task Logout_clears_the_refresh_cookie()
    {
        await RegisterAsync("logout-cookie-user");
        var (_, session, _) = await LoginAsync("logout-cookie-user");

        var res = await LogoutAsync(session);

        Assert.Contains(res.Headers.GetValues("Set-Cookie"), c => c.StartsWith("refresh_token=;", StringComparison.Ordinal));
    }

    [Fact]
    public async Task Logout_revokes_only_that_session()
    {
        await RegisterAsync("logout-user");
        var (_, sessionA, _) = await LoginAsync("logout-user");
        var (_, sessionB, _) = await LoginAsync("logout-user");

        await LogoutAsync(sessionA);

        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(sessionA)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await RefreshAsync(sessionB)).StatusCode);
    }

    [Fact]
    public async Task Logout_without_a_cookie_still_succeeds()
    {
        var res = await Client().PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    private const int ActingAdminId = 900_001;
    private const string ResetPassword = "brand-new-pass";

    private async Task ResetPasswordAsAdminAsync(int userId)
    {
        var admin = _factory.CreateAuthenticatedClient(ActingAdminId, username: "some-admin", isAdmin: true);
        var reset = await admin.PostAsJsonAsync($"/api/admin/users/{userId}/password", new { newPassword = ResetPassword });
        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);
    }

    [Fact]
    public async Task Admin_password_reset_is_audited_with_the_admin_and_the_user()
    {
        await RegisterAsync("audited-reset-user");
        var (_, _, userId) = await LoginAsync("audited-reset-user");

        await ResetPasswordAsAdminAsync(userId);

        var entry = await _factory.QueryDbAsync(db => db.AdminAuditEntries.SingleAsync(e => e.TargetUserId == userId));
        Assert.Equal((ActingAdminId, AdminAuditActions.PasswordReset), (entry.AdminUserId, entry.Action));
    }

    [Fact]
    public async Task Admin_password_reset_ends_every_session()
    {
        await RegisterAsync("reset-user");
        var (_, sessionA, userId) = await LoginAsync("reset-user");
        var (_, sessionB, _) = await LoginAsync("reset-user");

        await ResetPasswordAsAdminAsync(userId);

        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(sessionA)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(sessionB)).StatusCode);
    }

    [Fact]
    public async Task Admin_password_reset_ends_existing_access_tokens_immediately()
    {
        await RegisterAsync("reset-access-user");
        var (accessToken, _, userId) = await LoginAsync("reset-access-user");

        await ResetPasswordAsAdminAsync(userId);

        Assert.Equal(HttpStatusCode.Unauthorized, (await MeAsync(accessToken)).StatusCode);
    }

    [Fact]
    public async Task Access_token_with_an_admin_role_the_user_no_longer_has_is_rejected()
    {
        var demoted = await SeedUserAsync("demoted-admin", isAdmin: false);
        var staleAdminToken = TestAuth.CreateToken(_factory.Services, demoted.Id, "demoted-admin", isAdmin: true);

        Assert.Equal(HttpStatusCode.Unauthorized, (await MeAsync(staleAdminToken)).StatusCode);
    }

    [Fact]
    public async Task Rejected_tokens_get_no_error_details_in_the_challenge()
    {
        var jwt = _factory.Services.GetRequiredService<IOptions<JwtOptions>>().Value;
        var expired = TestAuth.CreateToken(jwt, 1, "anyone", lifetime: TimeSpan.FromHours(-1));

        var res = await ChangePasswordAsync(expired, Password, "changed-pass-1");

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
        var challenge = Assert.Single(res.Headers.WwwAuthenticate);
        Assert.Equal("Bearer", challenge.Scheme);
        Assert.Null(challenge.Parameter);
    }

    private Task<HttpResponseMessage> MeAsync(string accessToken)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me");
        request.Headers.Authorization = new("Bearer", accessToken);
        return Client().SendAsync(request);
    }

    [Fact]
    public async Task A_deleted_users_refresh_token_does_not_fit_a_new_account_that_reuses_the_id()
    {
        await RegisterAsync("gone-user");
        var (_, oldSession, oldId) = await LoginAsync("gone-user");
        await _factory.WithDbAsync(async db =>
        {
            await db.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM Users WHERE Id = {oldId}");
            await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE sqlite_sequence SET seq = {oldId - 1} WHERE name = 'Users'");
        });

        await RegisterAsync("new-owner");
        var (_, _, newId) = await LoginAsync("new-owner");

        Assert.Equal(oldId, newId);
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(oldSession)).StatusCode);
    }

    [Fact]
    public async Task Admin_password_reset_rejects_the_old_password()
    {
        await RegisterAsync("reset-old-user");
        var (_, _, userId) = await LoginAsync("reset-old-user");

        await ResetPasswordAsAdminAsync(userId);

        var oldPassword = await Client().PostAsJsonAsync("/api/auth/login", new { username = "reset-old-user", password = Password });
        Assert.Equal(HttpStatusCode.Unauthorized, oldPassword.StatusCode);
    }

    [Fact]
    public async Task Admin_password_reset_new_password_logs_in_and_its_session_can_refresh()
    {
        await RegisterAsync("reset-new-user");
        var (_, _, userId) = await LoginAsync("reset-new-user");

        await ResetPasswordAsAdminAsync(userId);

        var (_, fresh, _) = await LoginAsync("reset-new-user", ResetPassword);
        Assert.Equal(HttpStatusCode.OK, (await RefreshAsync(fresh)).StatusCode);
    }

    private async Task<HttpClient> SeedAdminClientAsync(string username)
    {
        var admin = await SeedUserAsync(username, isAdmin: true);
        return _factory.CreateAuthenticatedClient(admin.Id, username, isAdmin: true);
    }

    private async Task<User> SeedUserAsync(string username, bool isAdmin = false)
    {
        var user = new User { Username = username, PasswordHash = "x", IsAdmin = isAdmin };
        await _factory.WithDbAsync(async db =>
        {
            db.Users.Add(user);
            await db.SaveChangesAsync();
        });
        return user;
    }

    [Fact]
    public async Task Admin_password_reset_of_another_admin_is_forbidden()
    {
        var otherAdmin = await SeedUserAsync("other-admin", isAdmin: true);
        var admin = await SeedAdminClientAsync("acting-admin-other");

        var forbidden = await admin.PostAsJsonAsync($"/api/admin/users/{otherAdmin.Id}/password", new { newPassword = "long-enough-1" });

        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
        Assert.Equal("Cannot reset another admin's password", (await ReadJsonAsync(forbidden)).GetProperty("message").GetString());
    }

    [Fact]
    public async Task Admin_password_reset_rejects_a_too_short_password()
    {
        var plain = await SeedUserAsync("plain-target");
        var admin = await SeedAdminClientAsync("acting-admin-short");

        var tooShort = await admin.PostAsJsonAsync($"/api/admin/users/{plain.Id}/password", new { newPassword = "short" });

        Assert.Equal(HttpStatusCode.BadRequest, tooShort.StatusCode);
    }

    [Fact]
    public async Task Admin_cannot_reset_their_own_password_without_the_current_one()
    {
        var selfAdmin = await SeedUserAsync("self-admin", isAdmin: true);
        var self = _factory.CreateAuthenticatedClient(userId: selfAdmin.Id, username: "self-admin", isAdmin: true);

        var res = await self.PostAsJsonAsync($"/api/admin/users/{selfAdmin.Id}/password", new { newPassword = "long-enough-1" });

        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
        await _factory.WithDbAsync(async db =>
            Assert.Equal(0, (await db.Users.AsNoTracking().SingleAsync(u => u.Id == selfAdmin.Id)).TokenVersion));
    }

    [Fact]
    public async Task Password_change_ends_other_sessions_and_returns_a_working_one()
    {
        await RegisterAsync("changer");
        var (oldAccess, otherSession, _) = await LoginAsync("changer");

        var res = await ChangePasswordAsync(oldAccess, Password, "changed-pass-1");

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var newAccess = (await ReadJsonAsync(res)).GetProperty("accessToken").GetString()!;
        Assert.NotNull(RefreshCookie.ValueFrom(res));
        Assert.Equal(HttpStatusCode.OK, (await MeAsync(newAccess)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await MeAsync(oldAccess)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(otherSession)).StatusCode);
        await LoginAsync("changer", "changed-pass-1");
    }

    [Fact]
    public async Task Password_change_with_a_wrong_current_password_is_400_and_changes_nothing()
    {
        await RegisterAsync("wrong-current");
        var (access, _, _) = await LoginAsync("wrong-current");

        var res = await ChangePasswordAsync(access, "not-my-password", "changed-pass-1");

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await MeAsync(access)).StatusCode);
        await LoginAsync("wrong-current");
    }

    [Fact]
    public async Task Password_change_rejects_a_too_short_new_password_and_anonymous_callers()
    {
        await RegisterAsync("short-new");
        var (access, _, _) = await LoginAsync("short-new");

        var tooShort = await ChangePasswordAsync(access, Password, "short");
        var anonymous = await Client().PostAsJsonAsync("/api/auth/password", new { currentPassword = Password, newPassword = "changed-pass-1" });

        Assert.Equal(HttpStatusCode.BadRequest, tooShort.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
    }

    private Task<HttpResponseMessage> ChangePasswordAsync(string accessToken, string currentPassword, string newPassword)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/password")
        {
            Content = JsonContent.Create(new { currentPassword, newPassword })
        };
        request.Headers.Authorization = new("Bearer", accessToken);
        return Client().SendAsync(request);
    }

    [Fact]
    public async Task Admin_user_search_is_case_insensitive()
    {
        await _factory.WithDbAsync(async db =>
        {
            db.Users.Add(new User { Username = "MixedCaseSearch", PasswordHash = "x" });
            await db.SaveChangesAsync();
        });
        var admin = await SeedAdminClientAsync("search-admin");

        var json = await ReadJsonAsync(await admin.GetAsync("/api/admin/users?search=mixedcases"));

        Assert.Equal(1, json.GetProperty("totalCount").GetInt32());
        Assert.Equal("MixedCaseSearch", json.GetProperty("items")[0].GetProperty("username").GetString());
    }

    [Fact]
    public async Task Expired_revoked_tokens_are_purged_once_outside_the_refresh_clock_skew()
    {
        await _factory.WithDbAsync(async db =>
        {
            db.RevokedRefreshTokens.AddRange(
                new RevokedRefreshToken { Jti = "expired-jti", ExpiresAt = DateTime.UtcNow.AddDays(-1) },
                new RevokedRefreshToken { Jti = "within-skew-jti", ExpiresAt = DateTime.UtcNow.AddSeconds(-5) },
                new RevokedRefreshToken { Jti = "live-jti", ExpiresAt = DateTime.UtcNow.AddDays(1) });
            await db.SaveChangesAsync();
        });
        var service = ActivatorUtilities.CreateInstance<ScoringDayBackgroundService>(_factory.Services);

        var purged = await service.PurgeExpiredRevokedTokensAsync(CancellationToken.None);

        Assert.True(purged >= 1);
        await _factory.WithDbAsync(async db =>
        {
            Assert.False(await db.RevokedRefreshTokens.AnyAsync(t => t.Jti == "expired-jti"));
            Assert.True(await db.RevokedRefreshTokens.AnyAsync(t => t.Jti == "within-skew-jti"));
            Assert.True(await db.RevokedRefreshTokens.AnyAsync(t => t.Jti == "live-jti"));
        });
    }
}
