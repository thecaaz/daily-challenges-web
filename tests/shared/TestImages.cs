using System.Buffers.Binary;

namespace DailyChallenges.TestUtilities;

/// <summary>
/// The smallest structurally complete files the upload validator accepts: each format's signature, the header
/// that carries the pixel size and the minimal remaining structure (PNG IDAT and IEND, a JPEG scan and EOI).
/// Not decodable images; nothing in the backend decodes them.
/// </summary>
public static class TestImages
{
    public static readonly byte[] Png = PngOfSize(1, 1);
    public static readonly byte[] Jpeg = JpegOfSize(1, 1);
    public static readonly byte[] Webp = WebpVp8xOfSize(1, 1);

    /// <summary>Signature, IHDR, one IDAT and IEND (CRCs left zero).</summary>
    public static byte[] PngOfSize(uint width, uint height)
    {
        var header = new byte[13];
        BinaryPrimitives.WriteUInt32BigEndian(header, width);
        BinaryPrimitives.WriteUInt32BigEndian(header.AsSpan(4), height);
        header[8] = 8;
        header[9] = 6;
        return [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, .. PngChunk("IHDR", header), .. PngChunk("IDAT", [0x78, 0x9C]), .. PngChunk("IEND", [])];
    }

    /// <summary>A PNG chunk: length, type, data and a zero CRC.</summary>
    public static byte[] PngChunk(string type, byte[] data)
    {
        var length = new byte[4];
        BinaryPrimitives.WriteUInt32BigEndian(length, (uint)data.Length);
        return [.. length, .. System.Text.Encoding.ASCII.GetBytes(type), .. data, 0, 0, 0, 0];
    }

    /// <summary>SOI, a JFIF APP0 segment, a baseline SOF0 segment, one scan (with a stuffed FF00) and EOI.</summary>
    public static byte[] JpegOfSize(ushort width, ushort height) =>
        [0xFF, 0xD8, .. JpegApp0, .. JpegFrame(width, height), .. JpegScan, 0xFF, 0xD9];

    public static byte[] JpegApp0 => [0xFF, 0xE0, 0, 16, .. "JFIF\0"u8, 1, 1, 0, 0, 1, 0, 1, 0, 0];

    /// <summary>A scan header for one component followed by entropy-coded data containing a stuffed FF00.</summary>
    public static byte[] JpegScan => [0xFF, 0xDA, 0, 8, 1, 1, 0, 0, 63, 0, 0x12, 0xFF, 0x00, 0x34];

    public static byte[] JpegFrame(ushort width, ushort height, byte marker = 0xC0) =>
        [0xFF, marker, 0, 11, 8, (byte)(height >> 8), (byte)height, (byte)(width >> 8), (byte)width, 1, 1, 0x11, 0];

    /// <summary>A marker segment with its length.</summary>
    public static byte[] JpegSegment(byte marker, byte[] payload) =>
        [0xFF, marker, (byte)((payload.Length + 2) >> 8), (byte)(payload.Length + 2), .. payload];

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
