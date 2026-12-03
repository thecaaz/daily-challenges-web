using System.Buffers.Binary;

namespace DailyChallenges.Services;

/// <summary>
/// Reads width and height from a PNG, JPEG or WebP header without decoding the image, by walking the format's
/// own structure: PNG IHDR, the first JPEG start-of-frame marker, WebP's VP8 / VP8L / VP8X chunk.
/// </summary>
public static class ImageDimensions
{
    private const int PngIhdrTypeOffset = 12;
    private const int PngWidthOffset = 16;
    private const int PngHeightOffset = 20;
    private static readonly byte[] PngIhdr = "IHDR"u8.ToArray();

    private const byte JpegMarkerPrefix = 0xFF;
    private const int JpegFirstSegmentOffset = 2;
    private const int JpegSofHeightOffset = 5;
    private const int JpegSofWidthOffset = 7;

    private const int WebpChunkTypeOffset = 12;
    private const int WebpPayloadOffset = 20;
    private const int Vp8lHeaderLength = 5;
    private const int Vp8xAndVp8HeaderLength = 10;
    private const byte Vp8lSignature = 0x2F;
    private const int Vp8lDimensionBits = 14;
    private const int Vp8lDimensionMask = (1 << Vp8lDimensionBits) - 1;
    private const int Vp8DimensionMask = 0x3FFF;
    private static readonly byte[] Vp8StartCode = [0x9D, 0x01, 0x2A];

    public static bool TryRead(ReadOnlySpan<byte> image, string contentType, out long width, out long height)
    {
        (width, height) = contentType switch
        {
            "image/png" => ReadPng(image),
            "image/jpeg" => ReadJpeg(image),
            "image/webp" => ReadWebp(image),
            _ => (0, 0)
        };
        return width > 0 && height > 0;
    }

    private static (long Width, long Height) ReadPng(ReadOnlySpan<byte> png)
    {
        if (png.Length < PngHeightOffset + sizeof(uint) || !png.Slice(PngIhdrTypeOffset, PngIhdr.Length).SequenceEqual(PngIhdr))
            return (0, 0);
        return (BinaryPrimitives.ReadUInt32BigEndian(png[PngWidthOffset..]), BinaryPrimitives.ReadUInt32BigEndian(png[PngHeightOffset..]));
    }

    /// <summary>Segment walk per ITU-T T.81 B.1.1: every marker but SOI/EOI/RSTn/TEM carries a 2-byte length.</summary>
    private static (long Width, long Height) ReadJpeg(ReadOnlySpan<byte> jpeg)
    {
        var offset = JpegFirstSegmentOffset;
        while (offset + JpegSofWidthOffset + sizeof(ushort) <= jpeg.Length)
        {
            if (jpeg[offset] != JpegMarkerPrefix) return (0, 0);
            var marker = jpeg[offset + 1];
            if (marker == JpegMarkerPrefix) { offset++; continue; }
            if (IsStartOfFrame(marker))
                return (BinaryPrimitives.ReadUInt16BigEndian(jpeg[(offset + JpegSofWidthOffset)..]),
                        BinaryPrimitives.ReadUInt16BigEndian(jpeg[(offset + JpegSofHeightOffset)..]));
            if (IsStandaloneMarker(marker)) { offset += 2; continue; }
            offset += 2 + BinaryPrimitives.ReadUInt16BigEndian(jpeg[(offset + 2)..]);
        }
        return (0, 0);
    }

    /// <summary>SOF0-SOF15, except DHT (C4), JPG (C8) and DAC (CC), which share the range.</summary>
    private static bool IsStartOfFrame(byte marker) =>
        marker is >= 0xC0 and <= 0xCF and not 0xC4 and not 0xC8 and not 0xCC;

    private static bool IsStandaloneMarker(byte marker) =>
        marker is 0x01 or 0xD8 or (>= 0xD0 and <= 0xD7);

    /// <summary>Layouts per the WebP container and bitstream specs (RFC 9649).</summary>
    private static (long Width, long Height) ReadWebp(ReadOnlySpan<byte> webp)
    {
        if (webp.Length < WebpPayloadOffset + Vp8lHeaderLength) return (0, 0);
        var payload = webp[WebpPayloadOffset..];
        var hasVp8Header = payload.Length >= Vp8xAndVp8HeaderLength;
        return webp.Slice(WebpChunkTypeOffset, 4) switch
        {
            var t when t.SequenceEqual("VP8X"u8) && hasVp8Header => (ReadUInt24(payload[4..]) + 1, ReadUInt24(payload[7..]) + 1),
            var t when t.SequenceEqual("VP8L"u8) && payload[0] == Vp8lSignature => ReadVp8l(payload),
            var t when t.SequenceEqual("VP8 "u8) && hasVp8Header && payload.Slice(3, 3).SequenceEqual(Vp8StartCode) =>
                (BinaryPrimitives.ReadUInt16LittleEndian(payload[6..]) & Vp8DimensionMask,
                 BinaryPrimitives.ReadUInt16LittleEndian(payload[8..]) & Vp8DimensionMask),
            _ => (0, 0)
        };
    }

    private static (long Width, long Height) ReadVp8l(ReadOnlySpan<byte> payload)
    {
        var bits = BinaryPrimitives.ReadUInt32LittleEndian(payload[1..]);
        return ((bits & Vp8lDimensionMask) + 1, ((bits >> Vp8lDimensionBits) & Vp8lDimensionMask) + 1);
    }

    private static long ReadUInt24(ReadOnlySpan<byte> bytes) => bytes[0] | (bytes[1] << 8) | (bytes[2] << 16);
}
