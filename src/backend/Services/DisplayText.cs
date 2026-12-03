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
/// empty. Allowed where real text needs them: ZWJ and ZWNJ between two visible non-Latin characters (emoji
/// sequences, Persian and Indic scripts); variation selectors right after a visible non-Latin base (emoji, CJK
/// ideographic variants, math, Mongolian) or in a keycap like 1-VS16-U+20E3; tag characters only as one of the
/// three emoji subdivision flags (England, Scotland, Wales); the blank Braille pattern only next to a Braille cell.
/// Private-use, unassigned, format and combining characters don't count as visible.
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

    /// <summary>The tag letters of the RGI emoji subdivision flags: gbeng, gbsct, gbwls.</summary>
    private static readonly string[] SubdivisionFlags = ["gbeng", "gbsct", "gbwls"];
    private const int TagOffset = 0xE0000;

    /// <summary>Default_Ignorable code points that are not Format characters, and blank-looking letters.</summary>
    private static readonly (int First, int Last)[] InvisibleRanges =
    [
        (0x00AD, 0x00AD), (0x034F, 0x034F), (0x115F, 0x1160), (0x17B4, 0x17B5), (0x180E, 0x180E), (0x2060, 0x206F),
        (0x3164, 0x3164), (0xFFA0, 0xFFA0), (0xFFF0, 0xFFF8), (0x1BCA0, 0x1BCA3), (0x1D159, 0x1D159), (0x1D173, 0x1D17A),
        (0xE0000, 0xE0FFF)
    ];

    private static readonly (int First, int Last)[] VariationSelectorRanges =
    [
        (0x180B, 0x180D), (0x180F, 0x180F), (0xFE00, 0xFE0F), (0xE0100, 0xE01EF)
    ];

    public static bool HasHiddenCharacters(string text)
    {
        if (!TryDecode(text, out var runes)) return true;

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
            if (value is ZeroWidthJoiner or ZeroWidthNonJoiner)
            {
                if (!JoinsNonLatinCharacters(runes, i)) return true;
                continue;
            }
            if (value == BrailleBlank)
            {
                if (!IsNextToBrailleCell(runes, i)) return true;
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

    /// <summary>Black flag, the tag letters of an RGI subdivision flag, then the cancel tag.</summary>
    private static bool TryMatchFlagTags(List<Rune> runes, int flagIndex, out int cancelIndex)
    {
        foreach (var flag in SubdivisionFlags)
        {
            cancelIndex = flagIndex + 1 + flag.Length;
            if (cancelIndex < runes.Count && runes[cancelIndex].Value == CancelTag && HasTags(runes, flagIndex + 1, flag))
                return true;
        }
        cancelIndex = flagIndex;
        return false;
    }

    private static bool HasTags(List<Rune> runes, int start, string letters)
    {
        for (var offset = 0; offset < letters.Length; offset++)
            if (runes[start + offset].Value != TagOffset + letters[offset]) return false;
        return true;
    }

    /// <summary>
    /// The base before the joiner (skipping the variation selectors and combining marks attached to it, as in
    /// flag-VS16-ZWJ-rainbow or a virama before ZWJ) and the character after it must be visible and non-Latin.
    /// </summary>
    private static bool JoinsNonLatinCharacters(List<Rune> runes, int joinerIndex)
    {
        var baseIndex = joinerIndex - 1;
        while (baseIndex >= 0 && IsAttachedToBase(runes[baseIndex])) baseIndex--;
        return baseIndex >= 0 && joinerIndex + 1 < runes.Count
            && IsVisibleNonLatin(runes[baseIndex]) && IsVisibleNonLatin(runes[joinerIndex + 1]);
    }

    private static bool IsAttachedToBase(Rune rune) =>
        IsVariationSelector(rune.Value) || Rune.GetUnicodeCategory(rune) is
            UnicodeCategory.NonSpacingMark or UnicodeCategory.SpacingCombiningMark or UnicodeCategory.EnclosingMark;

    private static bool IsNextToBrailleCell(List<Rune> runes, int index) =>
        (index > 0 && IsBrailleCell(runes[index - 1].Value)) || (index + 1 < runes.Count && IsBrailleCell(runes[index + 1].Value));

    private static bool IsBrailleCell(int value) => value is > BrailleBlank and <= 0x28FF;

    private static bool IsVariationSelector(int value) =>
        VariationSelectorRanges.Any(range => value >= range.First && value <= range.Last);

    /// <summary>
    /// After a visible non-Latin character (Latin letters have no variation sequences, so a selector there only
    /// disguises a name), or after an ASCII keycap base followed by the combining keycap.
    /// </summary>
    private static bool HasVariationBase(List<Rune> runes, int selectorIndex)
    {
        if (selectorIndex == 0) return false;
        var previous = runes[selectorIndex - 1];
        if (IsVisibleNonLatin(previous)) return true;
        return previous.IsAscii && CountsAsVisible(previous)
            && selectorIndex + 1 < runes.Count && runes[selectorIndex + 1].Value == CombiningEnclosingKeycap;
    }

    private static bool IsVisibleNonLatin(Rune rune) =>
        CountsAsVisible(rune) && !IsVariationSelector(rune.Value) && !IsLatin(rune.Value);

    /// <summary>ASCII, Latin-1, Latin Extended-A/B, IPA, Latin Extended Additional/C/D/E and fullwidth Latin.</summary>
    private static bool IsLatin(int value) =>
        value is <= 0x024F or >= 0x1E00 and <= 0x1EFF or >= 0x2C60 and <= 0x2C7F or >= 0xA720 and <= 0xA7FF
            or >= 0xAB30 and <= 0xAB6F or >= 0xFF21 and <= 0xFF5A;

    private static bool IsHidden(Rune rune)
    {
        var category = Rune.GetUnicodeCategory(rune);
        if (category is UnicodeCategory.Control or UnicodeCategory.Format or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator)
            return true;
        return InvisibleRanges.Any(range => rune.Value >= range.First && rune.Value <= range.Last);
    }

    private static bool CountsAsVisible(Rune rune) =>
        !Rune.IsWhiteSpace(rune) && Rune.GetUnicodeCategory(rune) is not (
            UnicodeCategory.PrivateUse or UnicodeCategory.OtherNotAssigned or UnicodeCategory.Surrogate or UnicodeCategory.Format
            or UnicodeCategory.NonSpacingMark or UnicodeCategory.EnclosingMark or UnicodeCategory.SpacingCombiningMark);
}
