using System.Buffers.Binary;

namespace DailyChallenges.Services;

/// <summary>
/// Removes metadata that can identify the uploader (EXIF with GPS position and camera serial, XMP, IPTC,
/// comments, text chunks) from a PNG, JPEG or WebP by walking the file's structure, without re-encoding the
/// pixels. Parts that affect rendering (JFIF, ICC colour profiles, Adobe colour transform) are kept. A file whose
/// structure can't be walked is returned unchanged.
/// </summary>
public static class ImageMetadata
{
    private const int PngSignatureLength = 8;
    private const int PngChunkOverhead = 12;
    private static readonly byte[][] PngMetadataChunks = ["eXIf"u8.ToArray(), "tEXt"u8.ToArray(), "iTXt"u8.ToArray(), "zTXt"u8.ToArray(), "tIME"u8.ToArray()];
    private static readonly byte[] PngEnd = "IEND"u8.ToArray();

    private const byte JpegMarkerPrefix = 0xFF;
    private const byte JpegStartOfScan = 0xDA;
    private const byte JpegEndOfImage = 0xD9;
    private static readonly byte[] JpegMetadataMarkers = [0xE1, 0xED, 0xFE];

    private const int RiffHeaderLength = 12;
    private const int RiffChunkHeaderLength = 8;
    private const int RiffSizeOffset = 4;
    private const int Vp8xFlagsOffset = RiffHeaderLength + RiffChunkHeaderLength;
    private const byte Vp8xExifFlag = 0x08;
    private const byte Vp8xXmpFlag = 0x04;
    private static readonly byte[][] WebpMetadataChunks = ["EXIF"u8.ToArray(), "XMP "u8.ToArray()];

    public static byte[] Strip(byte[] image, string contentType) => contentType switch
    {
        "image/png" => StripPng(image) ?? image,
        "image/jpeg" => StripJpeg(image) ?? image,
        "image/webp" => StripWebp(image) ?? image,
        _ => image
    };

    private static byte[]? StripPng(byte[] png)
    {
        using var output = new MemoryStream(png.Length);
        output.Write(png, 0, PngSignatureLength);
        var offset = PngSignatureLength;
        while (offset + PngChunkOverhead <= png.Length)
        {
            var chunkLength = PngChunkOverhead + (long)BinaryPrimitives.ReadUInt32BigEndian(png.AsSpan(offset));
            if (offset + chunkLength > png.Length) return null;
            var type = png.AsSpan(offset + 4, 4);
            if (!IsOneOf(type, PngMetadataChunks)) output.Write(png, offset, (int)chunkLength);
            offset += (int)chunkLength;
            if (type.SequenceEqual(PngEnd)) return output.ToArray();
        }
        return null;
    }

    /// <summary>Segments up to start-of-scan carry lengths (ITU-T T.81 B.1.1); the scan data after it is copied as is.</summary>
    private static byte[]? StripJpeg(byte[] jpeg)
    {
        using var output = new MemoryStream(jpeg.Length);
        output.Write(jpeg, 0, 2);
        var offset = 2;
        while (offset + 4 <= jpeg.Length)
        {
            if (jpeg[offset] != JpegMarkerPrefix) return null;
            var marker = jpeg[offset + 1];
            if (marker == JpegMarkerPrefix) { offset++; continue; }
            if (marker is JpegStartOfScan or JpegEndOfImage)
            {
                output.Write(jpeg, offset, jpeg.Length - offset);
                return output.ToArray();
            }
            var segmentLength = 2 + BinaryPrimitives.ReadUInt16BigEndian(jpeg.AsSpan(offset + 2));
            if (offset + segmentLength > jpeg.Length) return null;
            if (!JpegMetadataMarkers.Contains(marker)) output.Write(jpeg, offset, segmentLength);
            offset += segmentLength;
        }
        return null;
    }

    /// <summary>Drops EXIF/XMP chunks, clears their VP8X flags and rewrites the RIFF size (RFC 9649).</summary>
    private static byte[]? StripWebp(byte[] webp)
    {
        using var output = new MemoryStream(webp.Length);
        output.Write(webp, 0, RiffHeaderLength);
        var offset = RiffHeaderLength;
        while (offset + RiffChunkHeaderLength <= webp.Length)
        {
            var payloadLength = (long)BinaryPrimitives.ReadUInt32LittleEndian(webp.AsSpan(offset + 4));
            var chunkLength = RiffChunkHeaderLength + payloadLength + (payloadLength & 1);
            if (offset + chunkLength > webp.Length) return null;
            if (!IsOneOf(webp.AsSpan(offset, 4), WebpMetadataChunks)) output.Write(webp, offset, (int)chunkLength);
            offset += (int)chunkLength;
        }
        if (offset != webp.Length) return null;

        var stripped = output.ToArray();
        BinaryPrimitives.WriteUInt32LittleEndian(stripped.AsSpan(RiffSizeOffset), (uint)(stripped.Length - RiffChunkHeaderLength));
        if (stripped.AsSpan(RiffHeaderLength, 4).SequenceEqual("VP8X"u8))
            stripped[Vp8xFlagsOffset] &= unchecked((byte)~(Vp8xExifFlag | Vp8xXmpFlag));
        return stripped;
    }

    private static bool IsOneOf(ReadOnlySpan<byte> type, byte[][] names)
    {
        foreach (var name in names)
            if (type.SequenceEqual(name)) return true;
        return false;
    }
}
