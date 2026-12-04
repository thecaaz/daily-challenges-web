namespace DailyChallenges.Services;

/// <summary>Who may become the first admin (config section "Admin"). See <see cref="RegistrationService"/>.</summary>
public sealed class AdminBootstrapOptions
{
    public const string SectionName = "Admin";

    /// <summary>The account registered with this username (case-insensitive) becomes admin while there is no admin yet.</summary>
    public string? BootstrapUsername { get; set; }
}
