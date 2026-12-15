using DailyChallenges.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DailyChallenges.Data.Configurations;

/// <summary>
/// Usernames are unique case-insensitively: the column is <c>citext</c> (Postgres's case-insensitive text), so both
/// the unique index and plain <c>Username == x</c> lookups ignore case.
/// </summary>
internal sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public const string CaseInsensitiveText = "citext";

    public void Configure(EntityTypeBuilder<User> user)
    {
        user.Property(u => u.Username).HasColumnType(CaseInsensitiveText);
        user.HasIndex(u => u.Username).IsUnique();
    }
}
