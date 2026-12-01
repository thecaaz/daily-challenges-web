namespace DailyChallenges.DTOs;

/// <summary>Parts that were not asked for are null, so they are left out of the JSON.</summary>
public sealed record InfoDto
{
    public string? Version { get; init; }
    public string? RawVersion { get; init; }
    public string? Commit { get; init; }
    public string? Timestamp { get; init; }
    public string? Changelog { get; init; }
}
