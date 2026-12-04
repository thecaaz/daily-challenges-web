using System.Net;
using System.Net.Http.Json;
using DailyChallenges.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using static DailyChallenges.IntegrationTests.Infrastructure.HttpResponseJson;

namespace DailyChallenges.IntegrationTests;

public sealed class BootstrapUsernameApiFactory : ApiFactory
{
    public const string BootstrapUsername = "the-boss";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("Admin:BootstrapUsername", BootstrapUsername);
    }
}

public sealed class ProductionApiFactory : ApiFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseEnvironment("Production");
    }
}

public class AdminBootstrapUsernameTests(BootstrapUsernameApiFactory factory) : IClassFixture<BootstrapUsernameApiFactory>
{
    [Fact]
    public async Task Only_the_bootstrap_username_becomes_admin_and_only_while_there_is_none()
    {
        var first = await RegisterAsync(factory, "early-bird");
        var boss = await RegisterAsync(factory, "The-Boss");

        Assert.False(await IsAdminAsync(first));
        Assert.True(await IsAdminAsync(boss));
    }

    internal static async Task<HttpResponseMessage> RegisterAsync(ApiFactory factory, string username)
    {
        var res = await factory.CreateClient().PostAsJsonAsync("/api/auth/register", new { username, password = "password-123" });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return res;
    }

    internal static async Task<bool> IsAdminAsync(HttpResponseMessage registration) =>
        (await ReadJsonAsync(registration)).GetProperty("isAdmin").GetBoolean();
}

public class ProductionAdminBootstrapTests(ProductionApiFactory factory) : IClassFixture<ProductionApiFactory>
{
    [Fact]
    public async Task Without_a_bootstrap_username_the_first_account_in_production_is_not_admin()
    {
        var first = await AdminBootstrapUsernameTests.RegisterAsync(factory, "first-in-prod");

        Assert.False(await AdminBootstrapUsernameTests.IsAdminAsync(first));
    }
}
