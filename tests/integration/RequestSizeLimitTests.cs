using System.Net;
using System.Net.Http.Json;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;

namespace DailyChallenges.IntegrationTests;

/// <summary>On real Kestrel: the in-memory test server does not enforce request body size limits.</summary>
public sealed class KestrelApiFactory : ApiFactory
{
    public KestrelApiFactory() => UseKestrel(0);
}

public class RequestSizeLimitTests(KestrelApiFactory factory) : IClassFixture<KestrelApiFactory>
{
    [Fact]
    public async Task Json_bodies_over_the_default_limit_are_refused()
    {
        var client = factory.CreateAuthenticatedClient(31_001, "big-body");

        var res = await client.PostAsJsonAsync("/api/leagues", new { name = "Valid name", padding = new string('x', 100 * 1024) });

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, res.StatusCode);
        Assert.False(await factory.QueryDbAsync(db => Task.FromResult(db.Leagues.Any(l => l.Name == "Valid name"))));
    }

    [Fact]
    public async Task Json_bodies_under_the_limit_are_accepted()
    {
        var client = factory.CreateAuthenticatedClient(31_002, "small-body");

        var res = await client.PostAsJsonAsync("/api/leagues", new { name = "Small league", padding = new string('x', 10 * 1024) });

        Assert.Equal(HttpStatusCode.Created, res.StatusCode);
    }

    [Fact]
    public async Task Upload_actions_accept_bodies_over_the_json_limit()
    {
        var client = factory.CreateAuthenticatedClient(31_003, "uploader");
        var game = new Game { Name = "Upload limit game" };
        await factory.WithDbAsync(async db => { db.Games.Add(game); await db.SaveChangesAsync(); });
        using var form = new MultipartFormDataContent
        {
            { new StringContent(game.Id.ToString()), "gameId" },
            { new StringContent("42"), "score" },
            { new ByteArrayContent(new byte[1024 * 1024]), "screenshot", "shot.png" }
        };

        var res = await client.PostAsync("/api/submissions", form);

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        Assert.Contains("invalid file type", await res.Content.ReadAsStringAsync());
    }
}
