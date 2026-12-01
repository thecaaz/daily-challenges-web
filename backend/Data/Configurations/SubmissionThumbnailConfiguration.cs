using DailyChallenges.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DailyChallenges.Data.Configurations;

/// <summary>At most one thumbnail per submission, keyed by the submission id and deleted with it.</summary>
internal sealed class SubmissionThumbnailConfiguration : IEntityTypeConfiguration<SubmissionThumbnail>
{
    public void Configure(EntityTypeBuilder<SubmissionThumbnail> thumbnail)
    {
        thumbnail.HasKey(t => t.SubmissionId);

        thumbnail.HasOne(t => t.Submission)
            .WithOne(s => s.Thumbnail)
            .HasForeignKey<SubmissionThumbnail>(t => t.SubmissionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
