using System.Buffers.Binary;

namespace DailyChallenges.Services.Images;

/// <summary>
/// PNG per the W3C PNG specification (3rd edition): signature, IHDR first, chunks up to IEND. Ancillary chunks
/// outside the allow-list are dropped; an unknown critical chunk makes the file invalid, as it does for decoders.
/// </summary>
internal static class PngSanitizer
{
    private const int SignatureLength = 8;
    private const int ChunkOverhead = 12;
    private const int HeaderDataLength = 13;
    private const int TypeLength = 4;
    private const byte AncillaryBit = 0x20;
    private static readonly byte[] Signature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    private static readonly byte[] Header = "IHDR"u8.ToArray();
    private static readonly byte[] End = "IEND"u8.ToArray();

    private static readonly HashSet<string> RenderingChunks =
    [
        "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP", "sBIT", "sRGB", "cICP", "mDCV", "cLLI",
        "bKGD", "hIST", "pHYs", "sPLT", "acTL", "fcTL", "fdAT"
    ];

    public static SanitizedImage? Sanitize(byte[] png)
    {
        if (png.Length < SignatureLength || !png.AsSpan(0, SignatureLength).SequenceEqual(Signature)) return null;

        using var output = new MemoryStream(png.Length);
        output.Write(png, 0, SignatureLength);
        (long Width, long Height)? size = null;
        var offset = SignatureLength;
        while (offset + ChunkOverhead <= png.Length)
        {
            var dataLength = BinaryPrimitives.ReadUInt32BigEndian(png.AsSpan(offset));
            if (offset + ChunkOverhead + (long)dataLength > png.Length) return null;
            var chunkLength = ChunkOverhead + (int)dataLength;
            var type = png.AsSpan(offset + 4, TypeLength);
            if (!IsLetters(type)) return null;

            var isHeader = type.SequenceEqual(Header);
            if ((size is null) != isHeader) return null;
            if (isHeader)
            {
                if (dataLength != HeaderDataLength) return null;
                size = (BinaryPrimitives.ReadUInt32BigEndian(png.AsSpan(offset + 8)), BinaryPrimitives.ReadUInt32BigEndian(png.AsSpan(offset + 12)));
            }

            if (RenderingChunks.Contains(System.Text.Encoding.ASCII.GetString(type)))
                output.Write(png, offset, chunkLength);
            else if ((type[0] & AncillaryBit) == 0)
                return null;

            if (type.SequenceEqual(End) && size is { } canvas)
                return new SanitizedImage(canvas.Width, canvas.Height, output.ToArray());
            offset += chunkLength;
        }
        return null;
    }

    private static bool IsLetters(ReadOnlySpan<byte> type)
    {
        foreach (var b in type)
            if (!char.IsAsciiLetter((char)b)) return false;
        return true;
    }
}
