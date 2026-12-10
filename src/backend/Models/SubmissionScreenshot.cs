namespace DailyChallenges.Models;

/// <summary>
/// A submission's screenshot, stored in its own table rather than in the Submissions row, so loading
/// submissions (lists, rankings, the dashboard) never reads image bytes.
/// </summary>
public sealed class SubmissionScreenshot
{
    public int SubmissionId { get; set; }

    public Submission? Submission { get; set; }

    public byte[] Data { get; set; } = Array.Empty<byte>();
}
