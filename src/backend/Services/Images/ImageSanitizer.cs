namespace DailyChallenges.Services.Images;

/// <summary>An image whose structure was walked from start to end: its pixel size and its sanitized bytes.</summary>
public sealed record SanitizedImage(long Width, long Height, byte[] Data);

/// <summary>
/// Walks the whole structure of a PNG, JPEG or WebP without decoding pixels, reads its pixel size and rebuilds it
/// from an allow-list of the parts that affect rendering. Everything else is dropped: EXIF (GPS position, camera
/// serial), XMP, IPTC, comments, text chunks, embedded thumbnails, unknown parts and anything after the image's
/// end marker. A file that is not well-formed is refused (null), so a decoder can never see a different image
/// than the one that was checked.
/// </summary>
public static class ImageSanitizer
{
    public static SanitizedImage? Sanitize(byte[] image, string contentType) => contentType switch
    {
        "image/png" => PngSanitizer.Sanitize(image),
        "image/jpeg" => JpegSanitizer.Sanitize(image),
        "image/webp" => WebpSanitizer.Sanitize(image),
        _ => null
    };
}
