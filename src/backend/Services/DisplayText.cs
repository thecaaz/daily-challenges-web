using System.Buffers;
using System.Globalization;
using System.Text;

namespace DailyChallenges.Services;

/// <summary>
/// Rules for text one user writes and others read (league names, score text). It may not contain characters that
/// are invisible or change how the text around them reads, and must show at least one visible character:
/// control and format characters (bidirectional controls can reverse the rest of a sentence, e.g. of a
/// notification), line and paragraph separators, the other Unicode Default_Ignorable code points, blank-looking
/// characters (Hangul fillers, the musical null notehead) and ill-formed UTF-16. Those make two different names
/// look identical, carry hidden data or make a name look empty.
/// Joiners and variation selectors are allowed only where they change how real text renders (approximated with
/// code point ranges): ZWJ inside an emoji sequence, after a virama or a joining-script letter, or between an Indic
/// letter and a virama; ZWNJ after a virama, an Indic or a joining-script letter; VS15/VS16 after an emoji-capable
/// character or in a keycap; the other standardized variation selectors after non-ASCII math symbols, math script letters,
/// Myanmar letters and (FE00-FE02) CJK ideographs; ideographic variation selectors after CJK ideographs; Mongolian
/// variation selectors after Mongolian letters. Tag characters only form the three
/// emoji subdivision flags (England, Scotland, Wales); the blank Braille pattern needs a Braille neighbour.
/// Checked per code point, so characters outside the BMP are seen too. ZWJ between two emoji that form no defined
/// emoji sequence still passes; telling those apart needs the full emoji sequence data.
/// </summary>
public static class DisplayText
{
    private const int ZeroWidthNonJoiner = 0x200C;
    private const int ZeroWidthJoiner = 0x200D;
    private const int TextPresentationSelector = 0xFE0E;
    private const int EmojiPresentationSelector = 0xFE0F;
    private const int CombiningEnclosingKeycap = 0x20E3;
    private const int WavingBlackFlag = 0x1F3F4;
    private const int CancelTag = 0xE007F;
    private const int TagOffset = 0xE0000;
    private const int BrailleBlank = 0x2800;

    /// <summary>The tag letters of the RGI emoji subdivision flags: gbeng, gbsct, gbwls.</summary>
    private static readonly string[] SubdivisionFlags = ["gbeng", "gbsct", "gbwls"];

    /// <summary>Default_Ignorable code points that are not Format characters, and blank-looking characters.</summary>
    private static readonly (int First, int Last)[] InvisibleRanges =
    [
        (0x00AD, 0x00AD), (0x034F, 0x034F), (0x115F, 0x1160), (0x17B4, 0x17B5), (0x180E, 0x180E), (0x2060, 0x206F),
        (0x3164, 0x3164), (0xFFA0, 0xFFA0), (0xFFF0, 0xFFF8), (0x1BCA0, 0x1BCA3), (0x1D159, 0x1D159), (0x1D173, 0x1D17A),
        (0xE0000, 0xE0FFF)
    ];

    /// <summary>Characters with emoji presentation forms (an approximation of the Emoji property).</summary>
    private static readonly (int First, int Last)[] EmojiRanges =
    [
        (0x00A9, 0x00A9), (0x00AE, 0x00AE), (0x203C, 0x203C), (0x2049, 0x2049), (0x2122, 0x2122), (0x2139, 0x2139),
        (0x2194, 0x21AA), (0x231A, 0x23FF), (0x24C2, 0x24C2), (0x25AA, 0x25FE), (0x2600, 0x27BF), (0x2934, 0x2935),
        (0x2B05, 0x2B55), (0x3030, 0x3030), (0x303D, 0x303D), (0x3297, 0x3297), (0x3299, 0x3299), (0x1F000, 0x1FAFF)
    ];

    /// <summary>Scripts whose letters join (Arabic, Syriac, N'Ko, Mandaic, Mongolian, Hanifi Rohingya, Adlam).</summary>
    private static readonly (int First, int Last)[] ArabicFamilyRanges =
    [
        (0x0600, 0x06FF), (0x0700, 0x074F), (0x0750, 0x077F), (0x07C0, 0x07FF), (0x0840, 0x085F), (0x0860, 0x08FF),
        (0x1800, 0x18AF), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF), (0x10D00, 0x10D3F), (0x1E900, 0x1E95F)
    ];

    private static readonly (int First, int Last)[] CjkIdeographRanges =
    [
        (0x3400, 0x4DBF), (0x4E00, 0x9FFF), (0xF900, 0xFAFF), (0x20000, 0x323AF), (0x2EBF0, 0x2EE5F), (0x2F800, 0x2FA1F)
    ];

    /// <summary>
    /// Bases with standardized variants for FE00-FE0D besides CJK and math symbols: Myanmar (incl. Extended-A/B) and
    /// the mathematical script letters (chancery/roundhand variants), not other styled letters such as math bold.
    /// </summary>
    private static readonly (int First, int Last)[] StandardizedVariantRanges =
    [
        (0x1000, 0x109F), (0xA9E0, 0xA9FF), (0xAA60, 0xAA7F), (0x210A, 0x210B), (0x2110, 0x2110), (0x2112, 0x2112),
        (0x211B, 0x211B), (0x212C, 0x212C), (0x212F, 0x2131), (0x2134, 0x2134), (0x1D49C, 0x1D4CF)
    ];

    private static readonly HashSet<int> Viramas =
    [
        0x094D, 0x09CD, 0x0A4D, 0x0ACD, 0x0B4D, 0x0BCD, 0x0C4D, 0x0CCD, 0x0D3B, 0x0D3C, 0x0D4D, 0x0DCA, 0x1039, 0x103A,
        0x17D2, 0x1A60, 0x1B44, 0x1BAA, 0x1BAB, 0xA806, 0xA8C4, 0xA953, 0xA9C0, 0x11046, 0x110B9, 0x11133, 0x111C0,
        0x11235, 0x112EA, 0x1134D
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
            if (value == ZeroWidthJoiner)
            {
                if (!IsMeaningfulJoiner(runes, i)) return true;
                continue;
            }
            if (value == ZeroWidthNonJoiner)
            {
                if (!IsMeaningfulNonJoiner(runes, i)) return true;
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

    private static bool IsVariationSelector(int value) =>
        value is >= 0x180B and <= 0x180D or 0x180F or >= 0xFE00 and <= 0xFE0F or >= 0xE0100 and <= 0xE01EF;

    /// <summary>Each kind of variation selector after the kind of base it has variants for.</summary>
    private static bool HasVariationBase(List<Rune> runes, int selectorIndex)
    {
        if (selectorIndex == 0) return false;
        var selector = runes[selectorIndex].Value;
        var previous = runes[selectorIndex - 1];
        return selector switch
        {
            TextPresentationSelector or EmojiPresentationSelector => IsEmoji(previous.Value) || IsKeycap(runes, selectorIndex),
            >= 0xFE00 and <= 0xFE0D => HasStandardizedVariantBase(previous, selector),
            >= 0xE0100 => InRanges(previous.Value, CjkIdeographRanges),
            _ => previous.Value is >= 0x1820 and <= 0x18AF
        };
    }

    /// <summary>
    /// Non-ASCII math symbols (no ASCII or Latin-1 symbol has variants), math script letters, Myanmar letters, and CJK
    /// ideographs for the compatibility variants FE00-FE02.
    /// </summary>
    private static bool HasStandardizedVariantBase(Rune previous, int selector) =>
        (Rune.GetUnicodeCategory(previous) == UnicodeCategory.MathSymbol && previous.Value > 0xFF)
        || InRanges(previous.Value, StandardizedVariantRanges)
        || (selector <= 0xFE02 && InRanges(previous.Value, CjkIdeographRanges));

    /// <summary>An ASCII digit, # or * followed by VS16 and the combining keycap.</summary>
    private static bool IsKeycap(List<Rune> runes, int selectorIndex) =>
        runes[selectorIndex - 1].Value is >= '0' and <= '9' or '#' or '*'
        && selectorIndex + 1 < runes.Count && runes[selectorIndex + 1].Value == CombiningEnclosingKeycap;

    /// <summary>
    /// Inside an emoji sequence (emoji on both sides), after a virama or a joining-script letter, or between an
    /// Indic letter and a virama (Bengali ra + ya-phala, Sinhala touching letters).
    /// </summary>
    private static bool IsMeaningfulJoiner(List<Rune> runes, int joinerIndex)
    {
        if (joinerIndex == 0) return false;
        var previous = runes[joinerIndex - 1].Value;
        if (Viramas.Contains(previous) || InRanges(previous, ArabicFamilyRanges)) return true;
        var hasNext = joinerIndex + 1 < runes.Count;
        if (IsIndicLetter(previous) && hasNext && Viramas.Contains(runes[joinerIndex + 1].Value)) return true;

        var emojiBase = EmojiBaseBefore(runes, joinerIndex);
        return emojiBase >= 0 && hasNext && IsEmoji(runes[joinerIndex + 1].Value);
    }

    /// <summary>Devanagari to Sinhala, Myanmar and Khmer.</summary>
    private static bool IsIndicLetter(int value) => value is >= 0x0900 and <= 0x0DFF or >= 0x1000 and <= 0x109F or >= 0x1780 and <= 0x17FF;

    /// <summary>After a virama, an Indic letter (Devanagari to Malayalam) or an Arabic-family letter.</summary>
    private static bool IsMeaningfulNonJoiner(List<Rune> runes, int nonJoinerIndex)
    {
        if (nonJoinerIndex == 0) return false;
        var previous = runes[nonJoinerIndex - 1].Value;
        return Viramas.Contains(previous) || previous is >= 0x0900 and <= 0x0DFF || InRanges(previous, ArabicFamilyRanges);
    }

    /// <summary>The index of the emoji before a joiner, skipping an emoji presentation selector; -1 if there is none.</summary>
    private static int EmojiBaseBefore(List<Rune> runes, int joinerIndex)
    {
        var index = joinerIndex - 1;
        if (runes[index].Value == EmojiPresentationSelector) index--;
        return index >= 0 && IsEmoji(runes[index].Value) ? index : -1;
    }

    private static bool IsEmoji(int value) => InRanges(value, EmojiRanges);

    private static bool IsNextToBrailleCell(List<Rune> runes, int index) =>
        (index > 0 && IsBrailleCell(runes[index - 1].Value)) || (index + 1 < runes.Count && IsBrailleCell(runes[index + 1].Value));

    private static bool IsBrailleCell(int value) => value is > BrailleBlank and <= 0x28FF;

    private static bool IsHidden(Rune rune)
    {
        var category = Rune.GetUnicodeCategory(rune);
        if (category is UnicodeCategory.Control or UnicodeCategory.Format or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator)
            return true;
        return InRanges(rune.Value, InvisibleRanges);
    }

    private static bool CountsAsVisible(Rune rune) =>
        !Rune.IsWhiteSpace(rune) && Rune.GetUnicodeCategory(rune) is not (
            UnicodeCategory.PrivateUse or UnicodeCategory.OtherNotAssigned or UnicodeCategory.Surrogate or UnicodeCategory.Format
            or UnicodeCategory.NonSpacingMark or UnicodeCategory.EnclosingMark or UnicodeCategory.SpacingCombiningMark);

    private static bool InRanges(int value, (int First, int Last)[] ranges) =>
        ranges.Any(range => value >= range.First && value <= range.Last);
}
