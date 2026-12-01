using DailyChallenges.DTOs;

namespace DailyChallenges.Services.Contracts;

public interface IInfoService
{
    /// <summary>The included parts of the running release and the changelog; never throws for a missing file or an unreachable GitHub.</summary>
    Task<InfoDto> GetInfoAsync(InfoInclude include);
}

/// <summary>Which parts of <see cref="InfoDto"/> to fill: the release fields, the changelog, or both.</summary>
public sealed record InfoInclude(bool Release, bool Changelog)
{
    public const string ReleasePart = "release";
    public const string ChangelogPart = "changelog";

    public static readonly InfoInclude Everything = new(Release: true, Changelog: true);

    /// <summary>Null or empty means every part; unknown part names are ignored.</summary>
    public static InfoInclude Parse(string? include)
    {
        if (string.IsNullOrWhiteSpace(include)) return Everything;

        var parts = include.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        return new InfoInclude(parts.Contains(ReleasePart), parts.Contains(ChangelogPart));
    }
}

/// <summary>Contents of release-info.json.</summary>
public sealed record ReleaseInfo
{
    public string? Version { get; init; }
    public string? RawVersion { get; init; }
    public string? Commit { get; init; }
    public string? Timestamp { get; init; }
}
