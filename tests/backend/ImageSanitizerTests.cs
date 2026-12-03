using System.Buffers.Binary;
using DailyChallenges.Services.Images;
using DailyChallenges.TestUtilities;
using static DailyChallenges.TestUtilities.TestImages;

namespace DailyChallenges.Tests;

public class ImageSanitizerTests
{
    private static readonly byte[] Secret = "GPS 52.5N 13.4E"u8.ToArray();

    // ── JPEG ─────────────────────────────────────────────────────────────────

    [Fact]
    public void Jpeg_keeps_jfif_icc_and_adobe_and_the_scan_but_loses_exif_xmp_iptc_mpf_and_comments()
    {
        byte[] jpeg =
        [
            0xFF, 0xD8, .. JpegApp0,
            .. JpegSegment(0xE1, [.. "Exif\0\0"u8, .. Secret]),
            .. JpegSegment(0xE1, [.. "http://ns.adobe.com/xap/1.0/\0"u8, .. Secret]),
            .. JpegSegment(0xED, Secret),
            .. JpegSegment(0xFE, Secret),
            .. JpegSegment(0xE2, [.. "MPF\0"u8, .. Secret]),
            .. JpegSegment(0xE2, "ICC_PROFILE\0"u8.ToArray()),
            .. JpegSegment(0xEE, "Adobe"u8.ToArray()),
            .. JpegFrame(640, 480), .. JpegScan, 0xFF, 0xD9
        ];

        var image = ImageSanitizer.Sanitize(jpeg, "image/jpeg")!;

        Assert.Equal((640L, 480L), (image.Width, image.Height));
        byte[] expected =
        [
            0xFF, 0xD8, .. JpegApp0, .. JpegSegment(0xE2, "ICC_PROFILE\0"u8.ToArray()), .. JpegSegment(0xEE, "Adobe"u8.ToArray()),
            .. JpegFrame(640, 480), .. JpegScan, 0xFF, 0xD9
        ];
        Assert.Equal(expected, image.Data);
    }

    [Fact]
    public void Jpeg_keeps_only_the_jfif_header_of_app0_and_drops_its_thumbnail()
    {
        byte[] jfifWithThumbnail = [.. "JFIF\0"u8, 1, 2, 1, 0, 72, 0, 72, 2, 1, .. new byte[2 * 1 * 3], .. Secret];
        byte[] jpeg = [0xFF, 0xD8, .. JpegSegment(0xE0, jfifWithThumbnail), .. JpegSegment(0xE0, [.. "JFXX\0"u8, 0x10, .. Secret]),
            .. JpegFrame(8, 8), .. JpegScan, 0xFF, 0xD9];

        var image = ImageSanitizer.Sanitize(jpeg, "image/jpeg")!;

        byte[] expected = [0xFF, 0xD8, .. JpegSegment(0xE0, [.. "JFIF\0"u8, 1, 2, 1, 0, 72, 0, 72, 0, 0]), .. JpegFrame(8, 8), .. JpegScan, 0xFF, 0xD9];
        Assert.Equal(expected, image.Data);
    }

    [Fact]
    public void Jpeg_progressive_scans_with_tables_between_them_and_restart_markers_are_kept()
    {
        byte[] scanWithRestart = [.. JpegScan, 0xFF, 0xD0, 0x56, 0xFF, 0xFF, 0xD1, 0x78];
        byte[] jpeg = [0xFF, 0xD8, .. JpegFrame(10, 10, 0xC2), .. scanWithRestart, .. JpegSegment(0xC4, [0, 1, 2]), .. JpegScan, 0xFF, 0xD9];

        var image = ImageSanitizer.Sanitize(jpeg, "image/jpeg")!;

        Assert.Equal(jpeg, image.Data);
    }

    [Fact]
    public void Jpeg_loses_everything_after_its_end_marker()
    {
        var withTrailer = Jpeg.Concat(JpegOfSize(4000, 3000)).Concat(Secret).ToArray();

        var image = ImageSanitizer.Sanitize(withTrailer, "image/jpeg")!;

        Assert.Equal(Jpeg, image.Data);
    }

    public static IEnumerable<object[]> DisguisedJpegs() => new[]
    {
        new object[] { "a frame hidden in an FF00 'segment' (libjpeg skips FF00 and finds it)",
            (byte[])[0xFF, 0xD8, 0xFF, 0x00, 0, 15, .. JpegFrame(20000, 20000)[..11], .. JpegFrame(64, 64), .. JpegScan, 0xFF, 0xD9] },
        new object[] { "two frames", (byte[])[0xFF, 0xD8, .. JpegFrame(64, 64), .. JpegFrame(20000, 20000), .. JpegScan, 0xFF, 0xD9] },
        new object[] { "a reserved marker", (byte[])[0xFF, 0xD8, .. JpegSegment(0x50, [1, 2]), .. JpegFrame(64, 64), .. JpegScan, 0xFF, 0xD9] },
        new object[] { "a hierarchical frame", (byte[])[0xFF, 0xD8, .. JpegFrame(64, 64, 0xC5), .. JpegScan, 0xFF, 0xD9] },
        new object[] { "a scan before any frame", (byte[])[0xFF, 0xD8, .. JpegScan, .. JpegFrame(64, 64), 0xFF, 0xD9] },
        new object[] { "no scan", (byte[])[0xFF, 0xD8, .. JpegFrame(64, 64), 0xFF, 0xD9] },
        new object[] { "no end marker", Jpeg[..^2] },
        new object[] { "a segment longer than the file", (byte[])[0xFF, 0xD8, 0xFF, 0xE1, 0x40, 0x00, 1, 2] },
    };

    [Theory]
    [MemberData(nameof(DisguisedJpegs))]
    public void Malformed_or_ambiguous_jpegs_are_refused(string _, byte[] jpeg) =>
        Assert.Null(ImageSanitizer.Sanitize(jpeg, "image/jpeg"));

    // ── PNG ──────────────────────────────────────────────────────────────────

    [Fact]
    public void Png_keeps_rendering_chunks_and_loses_text_exif_unknown_ancillary_chunks_and_trailing_bytes()
    {
        var png = PngOfSize(3, 7);
        byte[] withMetadata =
        [
            .. png[..33], .. PngChunk("tEXt", [.. "Comment\0"u8, .. Secret]), .. PngChunk("eXIf", Secret), .. PngChunk("iCCP", [1]),
            .. PngChunk("caBX", Secret), .. png[33..], .. Secret
        ];

        var image = ImageSanitizer.Sanitize(withMetadata, "image/png")!;

        Assert.Equal((3L, 7L), (image.Width, image.Height));
        byte[] expected = [.. png[..33], .. PngChunk("iCCP", [1]), .. png[33..]];
        Assert.Equal(expected, image.Data);
    }

    public static IEnumerable<object[]> MalformedPngs() => new[]
    {
        new object[] { "no IEND", PngOfSize(3, 7)[..^12] },
        new object[] { "IHDR not first", (byte[])[.. Png[..8], .. PngChunk("IDAT", [1]), .. Png[8..]] },
        new object[] { "two IHDR", (byte[])[.. Png[..33], .. Png[8..33], .. Png[33..]] },
        new object[] { "an unknown critical chunk", (byte[])[.. Png[..33], .. PngChunk("ZZZZ", [1]), .. Png[33..]] },
        new object[] { "a chunk longer than the file", (byte[])[.. Png[..33], 0x7F, 0, 0, 0, .. "tEXt"u8] },
    };

    [Theory]
    [MemberData(nameof(MalformedPngs))]
    public void Malformed_pngs_are_refused(string _, byte[] png) =>
        Assert.Null(ImageSanitizer.Sanitize(png, "image/png"));

    // ── WebP ─────────────────────────────────────────────────────────────────

    [Fact]
    public void Webp_loses_exif_xmp_and_unknown_chunks_their_flags_and_trailing_bytes()
    {
        var extended = WebpVp8xOfSize(640, 480);
        extended[20] |= 0x08 | 0x04;
        var webp = Riff([.. extended[12..], .. RiffChunk("VP8L", [0x2F, 0, 0, 0, 0]), .. RiffChunk("EXIF", Secret), .. RiffChunk("XMP ", Secret), .. RiffChunk("ZZZZ", [1])])
            .Concat(Secret).ToArray();

        var image = ImageSanitizer.Sanitize(webp, "image/webp")!;

        Assert.Equal((640L, 480L), (image.Width, image.Height));
        var expectedHeader = WebpVp8xOfSize(640, 480);
        Assert.Equal(Riff([.. expectedHeader[12..], .. RiffChunk("VP8L", [0x2F, 0, 0, 0, 0])]), image.Data);
    }

    public static IEnumerable<object[]> MalformedWebps() => new[]
    {
        new object[] { "a VP8X chunk that isn't 10 bytes", Riff([.. RiffChunk("VP8X", []), .. RiffChunk("EXIF", new byte[10])]) },
        new object[] { "an unknown first chunk", Riff(RiffChunk("EXIF", new byte[10])) },
        new object[] { "a chunk longer than the container", Riff([.. "VP8L"u8, 0xFF, 0, 0, 0, 0x2F]) },
        new object[] { "a RIFF size beyond the file", (byte[])[.. "RIFF"u8, 0xFF, 0xFF, 0, 0, .. "WEBP"u8] },
    };

    [Theory]
    [MemberData(nameof(MalformedWebps))]
    public void Malformed_webps_are_refused(string _, byte[] webp) =>
        Assert.Null(ImageSanitizer.Sanitize(webp, "image/webp"));

    private static byte[] Riff(byte[] chunks)
    {
        var size = new byte[4];
        BinaryPrimitives.WriteUInt32LittleEndian(size, (uint)(chunks.Length + 4));
        return [.. "RIFF"u8, .. size, .. "WEBP"u8, .. chunks];
    }

    private static byte[] RiffChunk(string type, byte[] data)
    {
        var length = new byte[4];
        BinaryPrimitives.WriteUInt32LittleEndian(length, (uint)data.Length);
        return [.. System.Text.Encoding.ASCII.GetBytes(type), .. length, .. data, .. (data.Length % 2 == 1 ? new byte[] { 0 } : [])];
    }
}
