namespace DailyChallenges.Models;

/// <summary>
/// A submission's screenshot, stored in its own table rather than in the Submissions row. SQLite keeps a
/// large blob in a chain of overflow pages, and reading any column stored after it walks the whole chain,
/// so every submission list paid for the screenshots it never showed.
/// </summary>
public sealed class SubmissionScreenshot
{
    public int SubmissionId { get; set; }

    public Submission? Submission { get; set; }

    public byte[] Data { get; set; } = Array.Empty<byte>();
}
