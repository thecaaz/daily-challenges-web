using System.Net;
using System.Net.Http.Headers;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Models;
using DailyChallenges.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DailyChallenges.IntegrationTests;

/// <summary>
/// Browser caching of images. A past day's screenshot never changes, so browsers keep it; a current-day one
/// only while its signed URL is valid. Game images can be replaced by an admin, so browsers revalidate them.
/// Refused requests are never cacheable.
/// </summary>
public class ImageCachingTests : IClassFixture<HiddenScoresFixture>
{
    private const int PastDayMaxAgeSeconds = 7 * 24 * 60 * 60;

    private readonly HiddenScoresFixture _fx;

    public ImageCachingTests(HiddenScoresFixture fx) => _fx = fx;

    private HttpClient ImageClient() => _fx.Factory.CreateClient();

    [Fact]
    public async Task Past_day_screenshot_is_cached_privately_and_never_changes()
    {
        var res = await ImageClient().GetAsync($"/api/submissions/{_fx.OtherYesterday.Id}/screenshot");

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal(HiddenScoresFixture.Png, await res.Content.ReadAsByteArrayAsync());
        var cacheControl = res.Headers.CacheControl!;
        Assert.True(cacheControl.Private);
        Assert.Equal(TimeSpan.FromSeconds(PastDayMaxAgeSeconds), cacheControl.MaxAge);
        Assert.Contains(cacheControl.Extensions, e => e.Name == "immutable");
        Assert.NotNull(res.Content.Headers.LastModified);
    }

    [Fact]
    public async Task Past_day_screenshot_answers_a_revalidation_with_not_modified()
    {
        var url = $"/api/submissions/{_fx.OtherYesterday.Id}/screenshot";
        var first = await ImageClient().GetAsync(url);

        var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.IfModifiedSince = first.Content.Headers.LastModified;
        var revalidated = await ImageClient().SendAsync(request);

        Assert.Equal(HttpStatusCode.NotModified, revalidated.StatusCode);
    }

    [Fact]
    public async Task Signed_current_day_screenshot_is_cached_only_while_the_signature_is_valid()
    {
        var signer = _fx.Factory.Services.GetRequiredService<IScreenshotUrlSigner>();
        var url = signer.SignedUrl(_fx.OtherToday.Id);

        var res = await ImageClient().GetAsync(url);

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var cacheControl = res.Headers.CacheControl!;
        Assert.True(cacheControl.Private);
        Assert.InRange(cacheControl.MaxAge!.Value, TimeSpan.FromMinutes(45), ScreenshotUrlSigner.Validity);
        Assert.DoesNotContain(cacheControl.Extensions, e => e.Name == "immutable");
    }

    [Fact]
    public async Task Forbidden_current_day_screenshot_is_not_cacheable()
    {
        var res = await ImageClient().GetAsync($"/api/submissions/{_fx.OtherToday.Id}/screenshot");

        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
        Assert.Null(res.Headers.CacheControl?.MaxAge);
    }

    [Fact]
    public async Task Missing_screenshot_is_not_cacheable()
    {
        var res = await ImageClient().GetAsync("/api/submissions/999999/screenshot");

        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
        Assert.Null(res.Headers.CacheControl?.MaxAge);
    }

    [Fact]
    public async Task Game_image_is_revalidated_by_its_content_tag()
    {
        var gameId = await SeedGameWithImageAsync([1, 2, 3]);
        var url = $"/api/games/{gameId}/image";

        var first = await ImageClient().GetAsync(url);
        var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.IfNoneMatch.Add(first.Headers.ETag!);
        var revalidated = await ImageClient().SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.True(first.Headers.CacheControl!.NoCache);
        Assert.NotNull(first.Headers.ETag);
        Assert.Equal(HttpStatusCode.NotModified, revalidated.StatusCode);
    }

    [Fact]
    public async Task Replaced_game_image_gets_a_new_content_tag()
    {
        var gameId = await SeedGameWithImageAsync([4, 5, 6]);
        var url = $"/api/games/{gameId}/image";
        var before = (await ImageClient().GetAsync(url)).Headers.ETag!;

        await _fx.Factory.WithDbAsync(async db =>
        {
            var game = await db.Games.SingleAsync(g => g.Id == gameId);
            game.ScreenshotData = [7, 8, 9];
            await db.SaveChangesAsync();
        });
        var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.IfNoneMatch.Add(before);
        var after = await ImageClient().SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, after.StatusCode);
        Assert.NotEqual(before, after.Headers.ETag);
        Assert.Equal(new byte[] { 7, 8, 9 }, await after.Content.ReadAsByteArrayAsync());
    }

    [Theory]
    [InlineData("text/html", "application/octet-stream")]
    [InlineData("image/svg+xml", "application/octet-stream")]
    [InlineData("image/webp", "image/webp")]
    public async Task Images_are_served_only_as_known_image_types(string storedType, string servedType)
    {
        var id = await SeedGameWithImageAsync("<script>alert(1)</script>"u8.ToArray(), storedType);

        var res = await ImageClient().GetAsync($"/api/games/{id}/image");

        Assert.Equal(servedType, res.Content.Headers.ContentType?.MediaType);
    }

    private async Task<int> SeedGameWithImageAsync(byte[] image, string contentType = "image/png")
    {
        var game = new Game { Name = $"Image game {Guid.NewGuid():N}", ScreenshotData = image, ScreenshotContentType = contentType };
        await _fx.Factory.WithDbAsync(async db =>
        {
            db.Games.Add(game);
            await db.SaveChangesAsync();
        });
        return game.Id;
    }
}
