using DailyChallenges.DTOs;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class InfoService(ReleaseInfoReader releaseInfo, ChangelogCache changelog) : IInfoService
{
    /// <summary>Reported when there is no release-info.json (local builds).</summary>
    public const string DevelopmentVersion = "dev";

    public async Task<InfoDto> GetInfoAsync(InfoInclude include)
    {
        var info = include.Release ? await GetReleaseAsync() : new InfoDto();
        return include.Changelog ? info with { Changelog = await changelog.GetChangelogAsync() } : info;
    }

    private async Task<InfoDto> GetReleaseAsync()
    {
        var release = await releaseInfo.ReadAsync();
        return new InfoDto
        {
            Version = release?.Version ?? DevelopmentVersion,
            RawVersion = release?.RawVersion,
            Commit = release?.Commit,
            Timestamp = release?.Timestamp
        };
    }
}
