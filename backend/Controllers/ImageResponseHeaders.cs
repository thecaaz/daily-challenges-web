using System.Security.Cryptography;
using DailyChallenges.Services;
using Microsoft.Net.Http.Headers;

namespace DailyChallenges.Controllers;

/// <summary>
/// Cache validators and Cache-Control values for the image endpoints. Set only on successful responses, so a
/// refused or missing image is never cached.
/// </summary>
internal static class ImageResponseHeaders
{
    /// <summary>Browsers may keep the image but must ask whether it changed before every use.</summary>
    public const string RevalidateEveryTime = "no-cache";

    /// <summary>Private: screenshots of the current day are personal to viewers who may see them.</summary>
    public static string CacheControlFor(ScreenshotCaching caching)
    {
        var maxAge = $"private, max-age={(long)caching.MaxAge.TotalSeconds}";
        return caching.IsImmutable ? $"{maxAge}, immutable" : maxAge;
    }

    /// <summary>A strong ETag from the image's bytes, so it changes exactly when the image does.</summary>
    public static EntityTagHeaderValue ContentTagOf(byte[] content) =>
        new($"\"{Convert.ToHexString(SHA256.HashData(content))}\"");

    /// <summary>Stored timestamps are UTC without a kind.</summary>
    public static DateTimeOffset LastModifiedOf(DateTime storedUtc) =>
        new(DateTime.SpecifyKind(storedUtc, DateTimeKind.Utc));
}
