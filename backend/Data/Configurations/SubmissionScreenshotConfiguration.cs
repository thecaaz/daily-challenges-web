using DailyChallenges.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DailyChallenges.Data.Configurations;

/// <summary>
/// One screenshot per submission, keyed by the submission id (an INTEGER PRIMARY KEY, so SQLite's rowid) and
/// deleted with it.
/// </summary>
internal sealed class SubmissionScreenshotConfiguration : IEntityTypeConfiguration<SubmissionScreenshot>
{
    public void Configure(EntityTypeBuilder<SubmissionScreenshot> screenshot)
    {
        screenshot.HasKey(s => s.SubmissionId);

        screenshot.HasOne(s => s.Submission)
            .WithOne(s => s.Screenshot)
            .HasForeignKey<SubmissionScreenshot>(s => s.SubmissionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
