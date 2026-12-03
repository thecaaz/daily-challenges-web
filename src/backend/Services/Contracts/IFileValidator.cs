namespace DailyChallenges.Services;

/// <summary>An accepted upload: the content type detected from its bytes and the sanitized bytes to store.</summary>
public sealed record ValidatedImage(string ContentType, byte[] Data);

public interface IFileValidator
{
    /// <summary>Throws a ValidationException when the upload is larger than allowed, before any of it is read.</summary>
    void RequireWithinSizeLimit(IFormFile file);

    /// <summary>
    /// Checks size, magic bytes (PNG, JPEG, WebP), structure and pixel dimensions, and returns the image with
    /// metadata stripped. Throws a ValidationException for an invalid image.
    /// </summary>
    ValidatedImage ValidateImage(byte[] image);
}
