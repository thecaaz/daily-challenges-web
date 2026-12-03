namespace DailyChallenges.Services;

public interface IFileValidator
{
    /// <summary>Throws a ValidationException when the upload is larger than allowed, before any of it is read.</summary>
    void RequireWithinSizeLimit(IFormFile file);

    /// <summary>
    /// Checks size, magic bytes (PNG, JPEG, WebP) and pixel dimensions, and returns the content type derived from
    /// the bytes. Throws a ValidationException for an invalid image.
    /// </summary>
    string ValidateImage(ReadOnlySpan<byte> image);
}
