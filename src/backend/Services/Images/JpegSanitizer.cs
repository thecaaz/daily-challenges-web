using System.Buffers.Binary;

namespace DailyChallenges.Services.Images;

/// <summary>
/// JPEG per ITU-T T.81 (Annex B): SOI, marker segments, entropy-coded scans (with stuffed FF00 bytes and RSTn
/// markers), EOI. Exactly one non-hierarchical frame (SOF) is accepted; reserved, hierarchical and unknown markers
/// make the file invalid, so no decoder can find a frame the walk skipped. Among the application segments only ICC
/// profile APP2, Adobe APP14 and a JFIF APP0 reduced to its fixed header survive (a JFIF thumbnail can show the
/// uncropped original); everything after EOI is cut off.
/// </summary>
internal static class JpegSanitizer
{
    private const byte MarkerPrefix = 0xFF;
    private const byte StartOfImage = 0xD8;
    private const byte EndOfImage = 0xD9;
    private const byte StartOfScan = 0xDA;
    private const byte Temporary = 0x01;
    private const byte StuffedZero = 0x00;
    private const int MarkerLength = 2;
    private const int SegmentHeaderLength = 4;
    private const int MinFrameHeaderLength = 8;
    private const int FrameHeightOffset = 5;
    private const int FrameWidthOffset = 7;

    private static readonly byte[] JfifIdentifier = "JFIF\0"u8.ToArray();
    private static readonly byte[] IccIdentifier = "ICC_PROFILE\0"u8.ToArray();
    private static readonly byte[] AdobeIdentifier = "Adobe"u8.ToArray();

    /// <summary>"JFIF\0", version (2), density units (1), X and Y density (2 each): the JFIF header before its thumbnail.</summary>
    private const int JfifHeaderLength = 12;
    private static readonly byte[] NoJfifThumbnail = [0, 0];

    private enum SegmentKind { Keep, Drop, Frame, Scan, Jfif, Invalid }

    public static SanitizedImage? Sanitize(byte[] jpeg)
    {
        if (jpeg.Length < SegmentHeaderLength || jpeg[0] != MarkerPrefix || jpeg[1] != StartOfImage) return null;

        using var output = new MemoryStream(jpeg.Length);
        output.Write(jpeg, 0, MarkerLength);
        (long Width, long Height)? frame = null;
        var hasScan = false;
        var offset = MarkerLength;
        while (offset + 1 < jpeg.Length)
        {
            if (jpeg[offset] != MarkerPrefix) return null;
            var marker = jpeg[offset + 1];
            if (marker == MarkerPrefix) { offset++; continue; }
            if (marker == EndOfImage)
            {
                if (frame is null || !hasScan) return null;
                output.Write(jpeg, offset, MarkerLength);
                return new SanitizedImage(frame.Value.Width, frame.Value.Height, output.ToArray());
            }
            if (marker == Temporary) { output.Write(jpeg, offset, MarkerLength); offset += MarkerLength; continue; }

            if (offset + SegmentHeaderLength > jpeg.Length) return null;
            var segmentLength = MarkerLength + BinaryPrimitives.ReadUInt16BigEndian(jpeg.AsSpan(offset + 2));
            if (segmentLength < SegmentHeaderLength || offset + segmentLength > jpeg.Length) return null;
            var payload = jpeg.AsSpan(offset + SegmentHeaderLength, segmentLength - SegmentHeaderLength);

            switch (Classify(marker, payload))
            {
                case SegmentKind.Invalid:
                    return null;
                case SegmentKind.Frame:
                    if (frame is not null || segmentLength - MarkerLength < MinFrameHeaderLength) return null;
                    frame = (BinaryPrimitives.ReadUInt16BigEndian(jpeg.AsSpan(offset + FrameWidthOffset)),
                             BinaryPrimitives.ReadUInt16BigEndian(jpeg.AsSpan(offset + FrameHeightOffset)));
                    output.Write(jpeg, offset, segmentLength);
                    break;
                case SegmentKind.Scan:
                    if (frame is null) return null;
                    var scanEnd = EndOfEntropyCodedData(jpeg, offset + segmentLength);
                    if (scanEnd < 0) return null;
                    output.Write(jpeg, offset, scanEnd - offset);
                    hasScan = true;
                    offset = scanEnd;
                    continue;
                case SegmentKind.Keep:
                    output.Write(jpeg, offset, segmentLength);
                    break;
                case SegmentKind.Jfif:
                    WriteJfifWithoutThumbnail(output, payload);
                    break;
            }
            offset += segmentLength;
        }
        return null;
    }

    private static SegmentKind Classify(byte marker, ReadOnlySpan<byte> payload) => marker switch
    {
        0xC0 or 0xC1 or 0xC2 or 0xC3 or 0xC9 or 0xCA or 0xCB => SegmentKind.Frame,
        0xC4 or 0xCC or 0xDB or 0xDC or 0xDD => SegmentKind.Keep,
        StartOfScan => SegmentKind.Scan,
        0xE0 => payload.StartsWith(JfifIdentifier) && payload.Length >= JfifHeaderLength + NoJfifThumbnail.Length ? SegmentKind.Jfif : SegmentKind.Drop,
        0xE2 => KeepIfStartsWith(payload, IccIdentifier),
        0xEE => KeepIfStartsWith(payload, AdobeIdentifier),
        >= 0xE1 and <= 0xEF or 0xFE => SegmentKind.Drop,
        _ => SegmentKind.Invalid
    };

    private static SegmentKind KeepIfStartsWith(ReadOnlySpan<byte> payload, byte[] identifier) =>
        payload.StartsWith(identifier) ? SegmentKind.Keep : SegmentKind.Drop;

    private static void WriteJfifWithoutThumbnail(MemoryStream output, ReadOnlySpan<byte> payload)
    {
        var length = MarkerLength + JfifHeaderLength + NoJfifThumbnail.Length;
        output.Write([MarkerPrefix, 0xE0, (byte)(length >> 8), (byte)length]);
        output.Write(payload[..JfifHeaderLength]);
        output.Write(NoJfifThumbnail);
    }

    /// <summary>
    /// The offset of the marker that ends the scan data starting at <paramref name="start"/>: the first FF not
    /// followed by a stuffed 00, a restart marker (D0-D7) or fill (FF). -1 when the file ends first.
    /// </summary>
    private static int EndOfEntropyCodedData(byte[] jpeg, int start)
    {
        for (var i = start; i + 1 < jpeg.Length; i++)
        {
            if (jpeg[i] != MarkerPrefix) continue;
            var next = jpeg[i + 1];
            if (next == StuffedZero || next is >= 0xD0 and <= 0xD7) { i++; continue; }
            if (next == MarkerPrefix) continue;
            return i;
        }
        return -1;
    }
}
