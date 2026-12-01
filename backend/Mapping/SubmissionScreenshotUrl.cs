namespace DailyChallenges.Mapping;

/// <summary>Plain (unsigned) URL of a submission's screenshot endpoint.</summary>
public static class SubmissionScreenshotUrl
{
    public static string Of(int submissionId) => $"/api/submissions/{submissionId}/screenshot";

    /// <summary>Null when the submission has no stored screenshot.</summary>
    public static string? For(int submissionId, string? screenshotContentType) =>
        string.IsNullOrEmpty(screenshotContentType) ? null : Of(submissionId);

    /// <summary>The query value of <see cref="ThumbnailOf"/>; the endpoint falls back to the full screenshot without one.</summary>
    public const string ThumbnailSize = "thumb";

    /// <summary>
    /// The thumbnail variant of a screenshot URL, plain or signed (the signature covers the submission, so it
    /// grants the thumbnail too). Null when there is no screenshot URL, e.g. while the score is hidden.
    /// </summary>
    public static string? ThumbnailOf(string? screenshotUrl) =>
        screenshotUrl == null ? null : $"{screenshotUrl}{(screenshotUrl.Contains('?') ? '&' : '?')}size={ThumbnailSize}";
}
