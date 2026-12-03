namespace DailyChallenges.Services;

/// <summary>
/// Reads an uploaded image into memory (screenshots are stored as DB blobs), keeping the
/// file-reading and validation logic out of the services that persist it. Metadata such as EXIF GPS positions
/// is stripped before the image is stored, since past days' screenshots are public.
/// </summary>
public sealed class LocalFileStorage(IFileValidator validator) : IFileStorage
{
    /// <summary>The image's bytes without metadata, and the content type detected from them (not the client-declared one).</summary>
    public async Task<(byte[]? Data, string? ContentType)> ReadFileAsync(IFormFile? file)
    {
        if (file == null || file.Length == 0) return (null, null);

        validator.RequireWithinSizeLimit(file);
        var data = await ReadAllBytesAsync(file);
        var contentType = validator.ValidateImage(data);
        return (ImageMetadata.Strip(data, contentType), contentType);
    }

    private static async Task<byte[]> ReadAllBytesAsync(IFormFile file)
    {
        using var buffer = new MemoryStream();
        await file.CopyToAsync(buffer);
        return buffer.ToArray();
    }
}
