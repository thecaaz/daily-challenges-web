using System.Buffers.Binary;

namespace DailyChallenges.TestUtilities;

/// <summary>
/// The smallest byte sequences the upload validator accepts: each format's signature plus the header that
/// carries its pixel size. Not decodable images; nothing in the backend decodes them.
/// </summary>
public static class TestImages
{
    public static readonly byte[] Png = PngOfSize(1, 1);
    public static readonly byte[] Jpeg = JpegOfSize(1, 1);
    public static readonly byte[] Webp = WebpVp8xOfSize(1, 1);

    /// <summary>Signature and IHDR chunk (CRC left zero).</summary>
    public static byte[] PngOfSize(uint width, uint height)
    {
        var png = new byte[33];
        new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13 }.CopyTo(png, 0);
        "IHDR"u8.CopyTo(png.AsSpan(12));
        BinaryPrimitives.WriteUInt32BigEndian(png.AsSpan(16), width);
        BinaryPrimitives.WriteUInt32BigEndian(png.AsSpan(20), height);
        png[24] = 8;
        png[25] = 6;
        return png;
    }

    /// <summary>SOI, a JFIF APP0 segment, a baseline SOF0 segment and EOI.</summary>
    public static byte[] JpegOfSize(ushort width, ushort height)
    {
        var jpeg = new List<byte> { 0xFF, 0xD8, 0xFF, 0xE0, 0, 16 };
        jpeg.AddRange("JFIF\0"u8.ToArray());
        jpeg.AddRange(new byte[] { 1, 1, 0, 0, 1, 0, 1, 0, 0 });
        jpeg.AddRange(new byte[] { 0xFF, 0xC0, 0, 11, 8, (byte)(height >> 8), (byte)height, (byte)(width >> 8), (byte)width, 1, 1, 0x11, 0 });
        jpeg.AddRange(new byte[] { 0xFF, 0xD9 });
        return jpeg.ToArray();
    }

    /// <summary>RIFF/WEBP container with a VP8X chunk (canvas size minus one, 24-bit little-endian).</summary>
    public static byte[] WebpVp8xOfSize(int width, int height)
    {
        var webp = new byte[30];
        "RIFF"u8.CopyTo(webp);
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(4), 22);
        "WEBPVP8X"u8.CopyTo(webp.AsSpan(8));
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(16), 10);
        WriteUInt24(webp.AsSpan(24), width - 1);
        WriteUInt24(webp.AsSpan(27), height - 1);
        return webp;
    }

    /// <summary>RIFF/WEBP container with a lossless VP8L chunk (14-bit width-1 and height-1).</summary>
    public static byte[] WebpVp8lOfSize(int width, int height)
    {
        var webp = new byte[25];
        "RIFF"u8.CopyTo(webp);
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(4), 17);
        "WEBPVP8L"u8.CopyTo(webp.AsSpan(8));
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(16), 5);
        webp[20] = 0x2F;
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(21), (uint)((width - 1) | ((height - 1) << 14)));
        return webp;
    }

    /// <summary>RIFF/WEBP container with a lossy VP8 key frame header.</summary>
    public static byte[] WebpVp8OfSize(ushort width, ushort height)
    {
        var webp = new byte[30];
        "RIFF"u8.CopyTo(webp);
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(4), 22);
        "WEBPVP8 "u8.CopyTo(webp.AsSpan(8));
        BinaryPrimitives.WriteUInt32LittleEndian(webp.AsSpan(16), 10);
        new byte[] { 0x9D, 0x01, 0x2A }.CopyTo(webp, 23);
        BinaryPrimitives.WriteUInt16LittleEndian(webp.AsSpan(26), width);
        BinaryPrimitives.WriteUInt16LittleEndian(webp.AsSpan(28), height);
        return webp;
    }

    private static void WriteUInt24(Span<byte> target, int value)
    {
        target[0] = (byte)value;
        target[1] = (byte)(value >> 8);
        target[2] = (byte)(value >> 16);
    }
}
