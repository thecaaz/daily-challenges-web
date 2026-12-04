namespace DailyChallenges.Controllers;

/// <summary>Response content types the controllers set explicitly.</summary>
internal static class ContentTypes
{
    /// <summary>Fallback for a stored blob without a known content type.</summary>
    public const string OctetStream = "application/octet-stream";
    public const string CsvUtf8 = "text/csv; charset=utf-8";

    /// <summary>
    /// Image types a stored blob may be served as. GIF is here for rows the NormalizeImageContentTypes
    /// migration labelled; uploads only accept PNG, JPEG and WebP.
    /// </summary>
    private static readonly HashSet<string> ServableImageTypes =
        new(["image/png", "image/jpeg", "image/webp", "image/gif"], StringComparer.OrdinalIgnoreCase);

    /// <summary>
    /// The stored content type when it is a known image type, otherwise <see cref="OctetStream"/>. Early rows
    /// stored the type the client declared, so a stored "text/html" must never reach a browser as such.
    /// </summary>
    public static string ForStoredImage(string? storedContentType) =>
        storedContentType != null && ServableImageTypes.Contains(storedContentType) ? storedContentType : OctetStream;
}
