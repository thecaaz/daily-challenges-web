using System.Buffers;
using System.Globalization;
using System.Text;

namespace DailyChallenges.Services;

/// <summary>
/// Rules for text one user writes and others read (league names, score text). It may not contain characters that
/// are invisible or change how the text around them reads, and must show at least one visible character:
/// control and format characters (bidirectional controls can reverse the rest of a sentence, e.g. of a
/// notification), line and paragraph separators, the other Unicode Default_Ignorable code points, blank-looking
/// letters (Hangul fillers) and ill-formed UTF-16. Those make two different names look identical or a name look
/// empty. Allowed where real text needs them: ZWJ and ZWNJ (emoji sequences, Persian and Indic scripts); variation
/// selectors right after a non-ASCII base (emoji, CJK ideographic variants, math, Mongolian) or in a keycap like
/// 1-VS16-U+20E3; tag characters only as a complete emoji flag sequence (black flag, tags, cancel tag); the blank
/// Braille pattern only in Braille text. Private-use, unassigned and combining characters don't count as visible.
/// Checked per code point, so characters outside the BMP are seen too.
/// </summary>
public static class DisplayText
{
    private const int ZeroWidthNonJoiner = 0x200C;
    private const int ZeroWidthJoiner = 0x200D;
    private const int CombiningEnclosingKeycap = 0x20E3;
    private const int WavingBlackFlag = 0x1F3F4;
    private const int CancelTag = 0xE007F;
    private const int BrailleBlank = 0x2800;
    private const int MaxFlagTagLength = 7;

    /// <summary>Default_Ignorable code points that are not Format characters, and blank-looking letters.</summary>
    private static readonly (int First, int Last)[] InvisibleRanges =
    [
        (0x00AD, 0x00AD), (0x034F, 0x034F), (0x115F, 0x1160), (0x17B4, 0x17B5), (0x180E, 0x180E), (0x2060, 0x206F),
        (0x3164, 0x3164), (0xFFA0, 0xFFA0), (0xFFF0, 0xFFF8), (0x1BCA0, 0x1BCA3), (0x1D173, 0x1D17A), (0xE0000, 0xE0FFF)
    ];

    private static readonly (int First, int Last)[] VariationSelectorRanges =
    [
        (0x180B, 0x180D), (0x180F, 0x180F), (0xFE00, 0xFE0F), (0xE0100, 0xE01EF)
    ];

    public static bool HasHiddenCharacters(string text)
    {
        if (!TryDecode(text, out var runes)) return true;

        var hasBraille = runes.Any(rune => rune.Value is > BrailleBlank and <= 0x28FF);
        var hasVisible = false;
        for (var i = 0; i < runes.Count; i++)
        {
            var value = runes[i].Value;
            if (value == WavingBlackFlag && TryMatchFlagTags(runes, i, out var cancelIndex))
            {
                hasVisible = true;
                i = cancelIndex;
                continue;
            }
            if (IsVariationSelector(value))
            {
                if (!HasVariationBase(runes, i)) return true;
                continue;
            }
            if (value is ZeroWidthJoiner or ZeroWidthNonJoiner) continue;
            if (value == BrailleBlank)
            {
                if (!hasBraille) return true;
                continue;
            }
            if (IsHidden(runes[i])) return true;
            hasVisible |= CountsAsVisible(runes[i]);
        }
        return !hasVisible;
    }

    private static bool TryDecode(string text, out List<Rune> runes)
    {
        runes = new List<Rune>(text.Length);
        var remaining = text.AsSpan();
        while (!remaining.IsEmpty)
        {
            if (Rune.DecodeFromUtf16(remaining, out var rune, out var consumed) != OperationStatus.Done) return false;
            runes.Add(rune);
            remaining = remaining[consumed..];
        }
        return true;
    }

    /// <summary>Black flag, then 1-7 tag letters or digits, then the cancel tag (Unicode emoji tag sequences).</summary>
    private static bool TryMatchFlagTags(List<Rune> runes, int flagIndex, out int cancelIndex)
    {
        var index = flagIndex + 1;
        while (index < runes.Count && IsTagLetterOrDigit(runes[index].Value)) index++;
        var tagCount = index - flagIndex - 1;
        cancelIndex = index;
        return tagCount is >= 1 and <= MaxFlagTagLength && index < runes.Count && runes[index].Value == CancelTag;
    }

    private static bool IsTagLetterOrDigit(int value) => value is >= 0xE0030 and <= 0xE0039 or >= 0xE0061 and <= 0xE007A;

    private static bool IsVariationSelector(int value) =>
        VariationSelectorRanges.Any(range => value >= range.First && value <= range.Last);

    /// <summary>
    /// After a visible non-ASCII character (Latin letters have no variation sequences, so a selector there only
    /// disguises a name), or after an ASCII keycap base followed by the combining keycap.
    /// </summary>
    private static bool HasVariationBase(List<Rune> runes, int selectorIndex)
    {
        if (selectorIndex == 0) return false;
        var previous = runes[selectorIndex - 1];
        if (IsVariationSelector(previous.Value) || Rune.IsWhiteSpace(previous) || !CountsAsVisible(previous)) return false;
        if (!previous.IsAscii) return true;
        return selectorIndex + 1 < runes.Count && runes[selectorIndex + 1].Value == CombiningEnclosingKeycap;
    }

    private static bool IsHidden(Rune rune)
    {
        var category = Rune.GetUnicodeCategory(rune);
        if (category is UnicodeCategory.Control or UnicodeCategory.Format or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator)
            return true;
        return InvisibleRanges.Any(range => rune.Value >= range.First && rune.Value <= range.Last);
    }

    private static bool CountsAsVisible(Rune rune) =>
        !Rune.IsWhiteSpace(rune) && Rune.GetUnicodeCategory(rune) is not (
            UnicodeCategory.PrivateUse or UnicodeCategory.OtherNotAssigned or UnicodeCategory.Surrogate
            or UnicodeCategory.NonSpacingMark or UnicodeCategory.EnclosingMark or UnicodeCategory.SpacingCombiningMark);
}
