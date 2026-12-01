using DailyChallenges.DTOs;
using DailyChallenges.Mapping;

namespace DailyChallenges.Tests;

public class SubmissionThumbnailUrlTests
{
    [Theory]
    [InlineData("/api/submissions/7/screenshot", "/api/submissions/7/screenshot?size=thumb")]
    [InlineData("/api/submissions/7/screenshot?exp=1&sig=ab", "/api/submissions/7/screenshot?exp=1&sig=ab&size=thumb")]
    public void The_thumbnail_url_is_the_screenshot_url_with_the_thumbnail_size(string screenshotUrl, string expected)
    {
        Assert.Equal(expected, SubmissionScreenshotUrl.ThumbnailOf(screenshotUrl));
    }

    [Fact]
    public void There_is_no_thumbnail_url_without_a_screenshot_url()
    {
        Assert.Null(SubmissionScreenshotUrl.ThumbnailOf(null));
    }

    [Fact]
    public void Dtos_derive_the_thumbnail_url_from_the_screenshot_url()
    {
        var submission = new SubmissionDto { ScreenshotUrl = "/api/submissions/7/screenshot" };
        var entry = new LeagueLeaderboardEntryDto { ScreenshotUrl = null };

        Assert.Equal("/api/submissions/7/screenshot?size=thumb", submission.ThumbnailUrl);
        Assert.Null(entry.ThumbnailUrl);
    }
}
