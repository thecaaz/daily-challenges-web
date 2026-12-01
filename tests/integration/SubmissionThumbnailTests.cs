using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;
using DailyChallenges.Services;
using Microsoft.EntityFrameworkCore;
using static DailyChallenges.IntegrationTests.Infrastructure.HttpResponseJson;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// Thumbnails are an optional upload that list views show instead of the full screenshot. They follow the
/// screenshot's visibility rules, fall back to the full screenshot when missing, and never fail a submission.
/// </summary>
public class SubmissionThumbnailTests
{
    private static readonly byte[] Screenshot = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4];
    private static readonly byte[] Thumbnail = [.. "RIFF"u8, 0, 0, 0, 0, .. "WEBP"u8, 9, 9];

    /// <summary>A game and a signed-in player; disposing it disposes the API host.</summary>
    private sealed class Scenario : IDisposable
    {
        public FixedClockApiFactory Factory { get; } = new();
        public HttpClient Client { get; private set; } = null!;
        public int GameId { get; private set; }

        public static async Task<Scenario> CreateAsync()
        {
            var scenario = new Scenario();
            var user = new User { Username = "thumb-user", PasswordHash = "x" };
            var game = new Game { Name = "Thumb game", ResetTime = TimeSpan.Zero };
            await scenario.Factory.WithDbAsync(async db =>
            {
                db.Users.Add(user);
                db.Games.Add(game);
                await db.SaveChangesAsync();
            });
            scenario.Client = scenario.Factory.CreateAuthenticatedClient(user.Id, user.Username);
            scenario.GameId = game.Id;
            return scenario;
        }

        public void Dispose() => Factory.Dispose();
    }

    private static MultipartFormDataContent SubmissionForm(int gameId, byte[]? thumbnail)
    {
        var form = new MultipartFormDataContent
        {
            { new StringContent(gameId.ToString()), "gameId" },
            { new StringContent("42"), "score" },
            { ImageContent(Screenshot, "image/png"), "screenshot", "shot.png" },
        };
        if (thumbnail != null) form.Add(ImageContent(thumbnail, "image/webp"), "thumbnail", "thumb.webp");
        return form;
    }

    private static ByteArrayContent ImageContent(byte[] bytes, string declaredType)
    {
        var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new MediaTypeHeaderValue(declaredType);
        return content;
    }

    private static async Task<JsonElement> SubmitAsync(HttpClient client, int gameId, byte[]? thumbnail)
    {
        var res = await client.PostAsync("/api/submissions", SubmissionForm(gameId, thumbnail));
        Assert.Equal(HttpStatusCode.Created, res.StatusCode);
        return (await ReadJsonAsync(res)).GetProperty("submission");
    }

    [Fact]
    public async Task A_submitted_thumbnail_is_served_at_the_thumbnail_url()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);

        var submission = await SubmitAsync(client, gameId, Thumbnail);
        var thumbnail = await factory.CreateClient().GetAsync(submission.GetProperty("thumbnailUrl").GetString());
        var full = await factory.CreateClient().GetAsync(submission.GetProperty("screenshotUrl").GetString());

        Assert.Equal(Thumbnail, await thumbnail.Content.ReadAsByteArrayAsync());
        Assert.Equal("image/webp", thumbnail.Content.Headers.ContentType?.MediaType);
        Assert.Equal(Screenshot, await full.Content.ReadAsByteArrayAsync());
    }

    [Fact]
    public async Task Without_a_thumbnail_the_thumbnail_url_serves_the_full_screenshot()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);

        var submission = await SubmitAsync(client, gameId, thumbnail: null);
        var res = await factory.CreateClient().GetAsync(submission.GetProperty("thumbnailUrl").GetString());

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal(Screenshot, await res.Content.ReadAsByteArrayAsync());
    }

    [Fact]
    public async Task An_invalid_thumbnail_is_dropped_and_the_submission_still_succeeds()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);

        var submission = await SubmitAsync(client, gameId, thumbnail: [1, 2, 3, 4]);

        Assert.False(await factory.QueryDbAsync(db => db.SubmissionThumbnails.AnyAsync()));
        Assert.Equal(42, submission.GetProperty("scoreValue").GetDouble());
    }

    [Fact]
    public async Task An_oversized_thumbnail_is_dropped_and_the_submission_still_succeeds()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);
        var oversized = new byte[SubmissionDraftBuilder.MaxThumbnailBytes + 1];
        Thumbnail.CopyTo(oversized, 0);

        await SubmitAsync(client, gameId, oversized);

        Assert.False(await factory.QueryDbAsync(db => db.SubmissionThumbnails.AnyAsync()));
    }

    [Fact]
    public async Task A_current_day_thumbnail_needs_the_signature_like_the_screenshot()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);

        var submission = await SubmitAsync(client, gameId, Thumbnail);
        var id = submission.GetProperty("id").GetInt32();
        var unsigned = await factory.CreateClient().GetAsync($"/api/submissions/{id}/screenshot?size=thumb");

        Assert.Equal(HttpStatusCode.Forbidden, unsigned.StatusCode);
        Assert.Matches(@"\?exp=\d+&sig=[0-9a-f]+&size=thumb$", submission.GetProperty("thumbnailUrl").GetString());
    }

    [Fact]
    public async Task A_masked_submission_has_no_thumbnail_url()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);
        var submission = await SubmitAsync(client, gameId, Thumbnail);

        var seenByStranger = await ReadSuccessJsonAsync(await factory.CreateClient().GetAsync($"/api/submissions/{submission.GetProperty("id").GetInt32()}"));

        Assert.False(seenByStranger.TryGetProperty("screenshotUrl", out _));
        Assert.False(seenByStranger.TryGetProperty("thumbnailUrl", out _));
    }

    [Fact]
    public async Task Deleting_a_submission_deletes_its_thumbnail()
    {
        using var scenario = await Scenario.CreateAsync();
        var (factory, client, gameId) = (scenario.Factory, scenario.Client, scenario.GameId);
        var submission = await SubmitAsync(client, gameId, Thumbnail);

        var admin = factory.CreateAuthenticatedClient(99_001, "thumb-admin", isAdmin: true);
        var deleted = await admin.DeleteAsync($"/api/submissions/{submission.GetProperty("id").GetInt32()}");

        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.False(await factory.QueryDbAsync(db => db.SubmissionThumbnails.AnyAsync()));
    }
}
