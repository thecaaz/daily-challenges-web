using System.Buffers.Binary;

namespace DailyChallenges.Services.Images;

/// <summary>
/// WebP per RFC 9649: a RIFF container whose first chunk is VP8 (lossy), VP8L (lossless) or VP8X (extended,
/// exactly 10 bytes). Chunks outside the allow-list (EXIF, XMP, unknown) are dropped, their VP8X flags cleared
/// and the RIFF size rewritten; bytes after the RIFF container are cut off.
/// </summary>
internal static class WebpSanitizer
{
    private const int RiffHeaderLength = 12;
    private const int ChunkHeaderLength = 8;
    private const int RiffSizeOffset = 4;
    private const int ExtendedHeaderLength = 10;
    private const int ExtendedFlagsOffset = RiffHeaderLength + ChunkHeaderLength;
    private const byte ExifFlag = 0x08;
    private const byte XmpFlag = 0x04;
    private const int LossyHeaderLength = 10;
    private const int LosslessHeaderLength = 5;
    private const byte LosslessSignature = 0x2F;
    private const int LosslessDimensionBits = 14;
    private const int LosslessDimensionMask = (1 << LosslessDimensionBits) - 1;
    private const int LossyDimensionMask = 0x3FFF;
    private static readonly byte[] LossyStartCode = [0x9D, 0x01, 0x2A];

    private static readonly HashSet<string> RenderingChunks = ["VP8X", "VP8 ", "VP8L", "ALPH", "ICCP", "ANIM", "ANMF"];

    public static SanitizedImage? Sanitize(byte[] webp)
    {
        if (webp.Length < RiffHeaderLength || !webp.AsSpan(0, 4).SequenceEqual("RIFF"u8) || !webp.AsSpan(8, 4).SequenceEqual("WEBP"u8))
            return null;
        var riffEnd = ChunkHeaderLength + (long)BinaryPrimitives.ReadUInt32LittleEndian(webp.AsSpan(RiffSizeOffset));
        if (riffEnd > webp.Length) return null;

        using var output = new MemoryStream(webp.Length);
        output.Write(webp, 0, RiffHeaderLength);
        (long Width, long Height)? size = null;
        var offset = RiffHeaderLength;
        while (offset < riffEnd)
        {
            if (offset + ChunkHeaderLength > riffEnd) return null;
            var type = webp.AsSpan(offset, 4);
            var payloadLength = (long)BinaryPrimitives.ReadUInt32LittleEndian(webp.AsSpan(offset + 4));
            var payloadEnd = offset + ChunkHeaderLength + payloadLength;
            if (payloadEnd > riffEnd) return null;
            var chunkEnd = (int)Math.Min(payloadEnd + (payloadLength & 1), riffEnd);
            var payload = webp.AsSpan(offset + ChunkHeaderLength, (int)payloadLength);

            if (size is null)
            {
                size = ReadCanvas(type, payload);
                if (size is null) return null;
            }
            if (RenderingChunks.Contains(System.Text.Encoding.ASCII.GetString(type)))
                output.Write(webp, offset, chunkEnd - offset);
            offset = chunkEnd;
        }
        if (size is null) return null;

        var sanitized = output.ToArray();
        BinaryPrimitives.WriteUInt32LittleEndian(sanitized.AsSpan(RiffSizeOffset), (uint)(sanitized.Length - ChunkHeaderLength));
        if (sanitized.AsSpan(RiffHeaderLength, 4).SequenceEqual("VP8X"u8))
            sanitized[ExtendedFlagsOffset] &= unchecked((byte)~(ExifFlag | XmpFlag));
        return new SanitizedImage(size.Value.Width, size.Value.Height, sanitized);
    }

    /// <summary>The canvas size from the first chunk, which must be VP8X, VP8 or VP8L; null for anything else.</summary>
    private static (long Width, long Height)? ReadCanvas(ReadOnlySpan<byte> type, ReadOnlySpan<byte> payload)
    {
        if (type.SequenceEqual("VP8X"u8))
            return payload.Length == ExtendedHeaderLength ? (ReadUInt24(payload[4..]) + 1, ReadUInt24(payload[7..]) + 1) : null;
        if (type.SequenceEqual("VP8L"u8))
            return payload.Length >= LosslessHeaderLength && payload[0] == LosslessSignature ? ReadLossless(payload) : null;
        if (type.SequenceEqual("VP8 "u8))
            return payload.Length >= LossyHeaderLength && payload.Slice(3, 3).SequenceEqual(LossyStartCode)
                ? (BinaryPrimitives.ReadUInt16LittleEndian(payload[6..]) & LossyDimensionMask,
                   BinaryPrimitives.ReadUInt16LittleEndian(payload[8..]) & LossyDimensionMask)
                : null;
        return null;
    }

    private static (long Width, long Height) ReadLossless(ReadOnlySpan<byte> payload)
    {
        var bits = BinaryPrimitives.ReadUInt32LittleEndian(payload[1..]);
        return ((bits & LosslessDimensionMask) + 1, ((bits >> LosslessDimensionBits) & LosslessDimensionMask) + 1);
    }

    private static long ReadUInt24(ReadOnlySpan<byte> bytes) => bytes[0] | (bytes[1] << 8) | (bytes[2] << 16);
}
