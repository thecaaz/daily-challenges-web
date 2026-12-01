namespace DailyChallenges.Models;

/// <summary>
/// A small copy of a submission's screenshot for list views, made by the browser at upload time. In its own
/// table (not next to the screenshot), so reading it never walks the full screenshot's overflow pages.
/// Older submissions have none; the screenshot endpoint then serves the full screenshot instead.
/// </summary>
public sealed class SubmissionThumbnail
{
    public int SubmissionId { get; set; }

    public Submission? Submission { get; set; }

    public byte[] Data { get; set; } = Array.Empty<byte>();

    public string ContentType { get; set; } = string.Empty;
}
