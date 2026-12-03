using DailyChallenges.Exceptions;
using DailyChallenges.Services;
using Microsoft.AspNetCore.Http;
using DailyChallenges.TestUtilities;
using Moq;

namespace DailyChallenges.Tests;

public class FileValidatorTests
{
    private readonly FileValidator _validator = new();

    internal static readonly byte[] Png = TestImages.Png;
    internal static readonly byte[] Jpeg = TestImages.Jpeg;
    internal static readonly byte[] Webp = TestImages.Webp;

    private static IFormFile MakeFile(byte[] content, string declaredType)
    {
        return new FormFile(new MemoryStream(content), 0, content.Length, "file", "upload.bin")
        {
            Headers = new HeaderDictionary(),
            ContentType = declaredType
        };
    }

    /// <summary>A file that claims a length without real content (for size checks).</summary>
    private static IFormFile MakeSizedFile(long length)
    {
        var mock = new Mock<IFormFile>();
        mock.Setup(f => f.Length).Returns(length);
        mock.Setup(f => f.OpenReadStream()).Returns(() => throw new InvalidOperationException("must not be read"));
        return mock.Object;
    }

    // ── Null / empty / size ──────────────────────────────────────────────────

    [Fact]
    public void Null_file_throws()
    {
        Assert.Throws<ArgumentNullException>(() => _validator.RequireWithinSizeLimit(null!));
    }

    [Fact]
    public void Empty_file_is_rejected()
    {
        var ex = Assert.Throws<ValidationException>(() => _validator.ValidateImage(Array.Empty<byte>()));
        Assert.Contains("empty", ex.Message);
    }

    [Fact]
    public void Exactly_at_limit_passes_the_size_check_without_being_read()
    {
        _validator.RequireWithinSizeLimit(MakeSizedFile(2 * 1024 * 1024));
    }

    [Fact]
    public void One_byte_over_limit_is_rejected_without_being_read()
    {
        var ex = Assert.Throws<ValidationException>(() => _validator.RequireWithinSizeLimit(MakeSizedFile(2 * 1024 * 1024 + 1)));
        Assert.Contains("large", ex.Message);
    }

    // ── Magic bytes ──────────────────────────────────────────────────────────

    public static IEnumerable<object[]> RealImages() => new[]
    {
        new object[] { Png, "image/png" },
        new object[] { Jpeg, "image/jpeg" },
        new object[] { Webp, "image/webp" },
        new object[] { TestImages.WebpVp8lOfSize(640, 480), "image/webp" },
        new object[] { TestImages.WebpVp8OfSize(640, 480), "image/webp" },
    };

    [Theory]
    [MemberData(nameof(RealImages))]
    public void Detects_type_from_bytes(byte[] content, string expected)
    {
        Assert.Equal(expected, _validator.ValidateImage(content));
    }

    public static IEnumerable<object[]> NotImages() => new[]
    {
        new object[] { "hello, I am text"u8.ToArray() },
        new object[] { "GIF89a\u0001\u0000\u0001\u0000"u8.ToArray() },             // GIF
        new object[] { new byte[] { 0x42, 0x4D, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 } }, // BMP
        new object[] { "%PDF-1.7 ......"u8.ToArray() },
        new object[] { "RIFF$\u0000\u0000\u0000WAVEfmt "u8.ToArray() },      // RIFF, but not WebP
        new object[] { new byte[] { 0x89, 0x50, 0x4E, 0x47 } },                   // truncated PNG signature
        new object[] { new byte[] { 0xFF, 0xD8 } },                               // truncated JPEG signature
        new object[] { "RIFF\u0000\u0000\u0000\u0000WEB"u8.ToArray() },           // truncated WebP header
    };

    [Theory]
    [MemberData(nameof(NotImages))]
    public void Non_images_are_rejected(byte[] content)
    {
        var ex = Assert.Throws<ValidationException>(() => _validator.ValidateImage(content));
        Assert.Contains("invalid file type", ex.Message);
    }

    // ── Pixel dimensions ─────────────────────────────────────────────────────

    public static IEnumerable<object[]> LargestAllowed() => new[]
    {
        new object[] { TestImages.PngOfSize(8192, 4096) },
        new object[] { TestImages.JpegOfSize(4000, 8192) },
        new object[] { TestImages.WebpVp8xOfSize(8192, 4882) },
        new object[] { TestImages.WebpVp8lOfSize(6000, 6000) },
    };

    [Theory]
    [MemberData(nameof(LargestAllowed))]
    public void Images_up_to_the_pixel_limits_pass(byte[] content)
    {
        _validator.ValidateImage(content);
    }

    public static IEnumerable<object[]> TooManyPixels() => new[]
    {
        new object[] { TestImages.PngOfSize(20000, 20000) },
        new object[] { TestImages.PngOfSize(8193, 10) },
        new object[] { TestImages.PngOfSize(uint.MaxValue, uint.MaxValue) },
        new object[] { TestImages.JpegOfSize(65000, 100) },
        new object[] { TestImages.JpegOfSize(7000, 7000) },
        new object[] { TestImages.WebpVp8xOfSize(16000, 16000) },
        new object[] { TestImages.WebpVp8lOfSize(16384, 16384) },
        new object[] { TestImages.WebpVp8OfSize(16383, 16383) },
    };

    [Theory]
    [MemberData(nameof(TooManyPixels))]
    public void Images_over_the_pixel_limits_are_rejected(byte[] content)
    {
        var ex = Assert.Throws<ValidationException>(() => _validator.ValidateImage(content));
        Assert.Contains("too large", ex.Message);
    }

    public static IEnumerable<object[]> UnreadableDimensions() => new[]
    {
        new object[] { new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52 } },
        new object[] { TestImages.PngOfSize(0, 10) },
        new object[] { new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1 } },
        new object[] { new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0xFF, 0xFF, 0, 0, 0, 0, 0, 0, 0 } },
        new object[] { "RIFF\u0000\u0000\u0000\u0000WEBPVP8 \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000"u8.ToArray() },
    };

    [Theory]
    [MemberData(nameof(UnreadableDimensions))]
    public void Images_whose_dimensions_cant_be_read_are_rejected(byte[] content)
    {
        var ex = Assert.Throws<ValidationException>(() => _validator.ValidateImage(content));
        Assert.Contains("dimensions", ex.Message);
    }

    [Fact]
    public void Jpeg_dimensions_are_found_after_large_metadata_segments()
    {
        var app1 = new byte[60_000];
        var jpeg = new List<byte> { 0xFF, 0xD8, 0xFF, 0xE1, (byte)((app1.Length + 2) >> 8), (byte)(app1.Length + 2) };
        jpeg.AddRange(app1);
        jpeg.AddRange(TestImages.JpegOfSize(9000, 10)[2..]);

        var ex = Assert.Throws<ValidationException>(() => _validator.ValidateImage(jpeg.ToArray()));
        Assert.Contains("too large", ex.Message);
    }

    [Fact]
    public async Task LocalFileStorage_returns_the_detected_type_and_all_bytes()
    {
        var storage = new LocalFileStorage(_validator);
        var (data, type) = await storage.ReadFileAsync(MakeFile(Png, "image/jpeg"));
        Assert.Equal("image/png", type);
        Assert.Equal(Png, data);
    }
}
