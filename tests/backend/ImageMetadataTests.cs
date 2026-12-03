using System.Buffers.Binary;
using DailyChallenges.Services;
using DailyChallenges.TestUtilities;

namespace DailyChallenges.Tests;

public class ImageMetadataTests
{
    private static readonly byte[] Secret = "GPS 52.5N 13.4E"u8.ToArray();

    [Fact]
    public void Jpeg_loses_exif_iptc_and_comments_but_keeps_jfif_frame_and_scan_data()
    {
        var jpeg = Concat(
            TestImages.Jpeg[..20],
            JpegSegment(0xE1, [.. "Exif\0\0"u8, .. Secret]),
            JpegSegment(0xED, Secret),
            JpegSegment(0xFE, Secret),
            JpegSegment(0xE2, "ICC_PROFILE\0"u8.ToArray()),
            TestImages.Jpeg[20..^2],
            [0xFF, 0xDA, 0, 2, 0x11, 0x22, 0xFF, 0x00, 0x33, 0xFF, 0xD9]);

        var stripped = ImageMetadata.Strip(jpeg, "image/jpeg");

        Assert.False(Contains(stripped, Secret));
        Assert.True(Contains(stripped, "JFIF"u8.ToArray()));
        Assert.True(Contains(stripped, "ICC_PROFILE"u8.ToArray()));
        Assert.True(Contains(stripped, TestImages.Jpeg[20..^2]));
        Assert.Equal(new byte[] { 0xFF, 0xDA, 0, 2, 0x11, 0x22, 0xFF, 0x00, 0x33, 0xFF, 0xD9 }, stripped[^11..]);
    }

    [Fact]
    public void Png_loses_text_and_exif_chunks_but_keeps_the_image_chunks()
    {
        var png = Concat(
            TestImages.Png,
            PngChunk("tEXt", [.. "Comment\0"u8, .. Secret]),
            PngChunk("eXIf", Secret),
            PngChunk("IDAT", [1, 2, 3]),
            PngChunk("iTXt", Secret),
            PngChunk("IEND", []));

        var stripped = ImageMetadata.Strip(png, "image/png");

        Assert.False(Contains(stripped, Secret));
        Assert.Equal(Concat(TestImages.Png, PngChunk("IDAT", [1, 2, 3]), PngChunk("IEND", [])), stripped);
    }

    [Fact]
    public void Webp_loses_exif_and_xmp_chunks_their_flags_and_gets_a_corrected_riff_size()
    {
        var vp8x = TestImages.Webp;
        vp8x[20] |= 0x08 | 0x04;
        var webp = Concat(vp8x, RiffChunk("VP8L", [0x2F, 0, 0, 0, 0]), RiffChunk("EXIF", Secret), RiffChunk("XMP ", Secret));
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(4), (uint)(webp.Length - 8));

        var stripped = ImageMetadata.Strip(webp, "image/webp");

        Assert.False(Contains(stripped, Secret));
        Assert.Equal(0, stripped[20] & (0x08 | 0x04));
        Assert.Equal((uint)(stripped.Length - 8), BinaryPrimitives.ReadUInt32LittleEndian(stripped.AsSpan(4)));
        Assert.True(Contains(stripped, RiffChunk("VP8L", [0x2F, 0, 0, 0, 0])));
    }

    [Theory]
    [InlineData("image/png")]
    [InlineData("image/jpeg")]
    [InlineData("image/webp")]
    public void A_file_whose_structure_cant_be_walked_is_returned_unchanged(string contentType)
    {
        var truncated = contentType switch
        {
            "image/png" => Concat(TestImages.Png, [0, 0, 0x10, 0, .. "tEXt"u8]),
            "image/jpeg" => Concat(TestImages.Jpeg[..2], [0xFF, 0xE1, 0x40, 0x00, 1, 2]),
            _ => Concat(TestImages.Webp, [.. "EXIF"u8, 0xFF, 0, 0, 0, 1])
        };

        Assert.Same(truncated, ImageMetadata.Strip(truncated, contentType));
    }

    private static byte[] JpegSegment(byte marker, byte[] payload) =>
        Concat([0xFF, marker, (byte)((payload.Length + 2) >> 8), (byte)(payload.Length + 2)], payload);

    private static byte[] PngChunk(string type, byte[] data)
    {
        var length = new byte[4];
        BinaryPrimitives.WriteUInt32BigEndian(length, (uint)data.Length);
        return Concat(length, System.Text.Encoding.ASCII.GetBytes(type), data, [0, 0, 0, 0]);
    }

    private static byte[] RiffChunk(string type, byte[] data)
    {
        var length = new byte[4];
        BinaryPrimitives.WriteUInt32LittleEndian(length, (uint)data.Length);
        return Concat(System.Text.Encoding.ASCII.GetBytes(type), length, data, data.Length % 2 == 1 ? [0] : []);
    }

    private static byte[] Concat(params byte[][] parts) => parts.SelectMany(p => p).ToArray();

    private static bool Contains(byte[] haystack, byte[] needle) => haystack.AsSpan().IndexOf(needle) >= 0;
}
