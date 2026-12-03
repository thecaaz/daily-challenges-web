using DailyChallenges.Exceptions;
using DailyChallenges.Services.Images;

namespace DailyChallenges.Services;

/// <summary>
/// Accepts well-formed PNG, JPEG and WebP images up to 2 MB and <see cref="MaxSide"/> × <see cref="MaxSide"/>
/// pixels (<see cref="MaxPixels"/> in all), and returns them sanitized (see <see cref="ImageSanitizer"/>). The type
/// is detected from the file's magic bytes; the content type the client declared is ignored. The pixel limit
/// matters because a small, highly compressed file can declare a huge canvas, which every browser showing it
/// would have to decode (a decompression bomb).
/// </summary>
public sealed class FileValidator : IFileValidator
{
    public const long MaxBytes = 2 * 1024 * 1024;
    public const int MaxSide = 8192;
    public const long MaxPixels = 40_000_000;
    private const int HeaderLength = 12;
    private const int WebpMarkerOffset = 8;

    private const string PngContentType = "image/png";
    private const string JpegContentType = "image/jpeg";
    private const string WebpContentType = "image/webp";

    private static readonly byte[] PngSignature = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
    private static readonly byte[] JpegSignature = { 0xFF, 0xD8, 0xFF };
    private static readonly byte[] RiffMarker = "RIFF"u8.ToArray();
    private static readonly byte[] WebpMarker = "WEBP"u8.ToArray();

    public void RequireWithinSizeLimit(IFormFile file)
    {
        ArgumentNullException.ThrowIfNull(file);
        if (file.Length > MaxBytes) throw new ValidationException("file too large (max 2 MB)");
    }

    public ValidatedImage ValidateImage(byte[] image)
    {
        if (image.Length == 0) throw new ValidationException("file is empty");
        if (image.Length > MaxBytes) throw new ValidationException("file too large (max 2 MB)");

        var contentType = DetectContentType(image)
            ?? throw new ValidationException("invalid file type (PNG, JPEG or WebP required)");
        var sanitized = ImageSanitizer.Sanitize(image, contentType)
            ?? throw new ValidationException("invalid image (its structure could not be read)");
        RequireAllowedDimensions(sanitized);
        return new ValidatedImage(contentType, sanitized.Data);
    }

    /// <summary>"image/png", "image/jpeg" or "image/webp" from the leading bytes; null for anything else.</summary>
    public static string? DetectContentType(ReadOnlySpan<byte> header)
    {
        if (header.StartsWith(PngSignature)) return PngContentType;
        if (header.StartsWith(JpegSignature)) return JpegContentType;
        if (IsWebp(header)) return WebpContentType;
        return null;
    }

    /// <summary>"RIFF" at offset 0 and "WEBP" at offset 8.</summary>
    private static bool IsWebp(ReadOnlySpan<byte> header) =>
        header.Length >= HeaderLength
        && header.StartsWith(RiffMarker)
        && header.Slice(WebpMarkerOffset, WebpMarker.Length).SequenceEqual(WebpMarker);

    private static void RequireAllowedDimensions(SanitizedImage image)
    {
        if (image.Width <= 0 || image.Height <= 0)
            throw new ValidationException("invalid image (it has no pixels)");
        if (image.Width > MaxSide || image.Height > MaxSide || image.Width * image.Height > MaxPixels)
            throw new ValidationException($"image too large (max {MaxSide} × {MaxSide} pixels)");
    }
}
