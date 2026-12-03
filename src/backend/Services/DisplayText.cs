using System.Globalization;
using System.Text;

namespace DailyChallenges.Services;

/// <summary>
/// Rules for text one user writes and others read (league names, score text). It may not contain characters that
/// are invisible or change how the text around them reads, and must show at least one visible character:
/// control characters, line and paragraph separators, bidirectional controls (which can reverse the rest of a
/// sentence, e.g. of a notification) and the other Unicode Default_Ignorable code points, plus blank-looking
/// letters (Hangul fillers, the blank Braille pattern). Those make two different names look identical or a name
/// look empty. Allowed exceptions, which visible emoji and some scripts need: ZWJ and ZWNJ, the emoji/text
/// variation selectors VS15 and VS16, and tag characters inside an emoji tag sequence (subdivision flags).
/// Checked per code point, so characters outside the BMP (tag characters) are seen too.
/// </summary>
public static class DisplayText
{
    private const int ZeroWidthNonJoiner = 0x200C;
    private const int ZeroWidthJoiner = 0x200D;
    private const int TextVariationSelector = 0xFE0E;
    private const int EmojiVariationSelector = 0xFE0F;
    private const int WavingBlackFlag = 0x1F3F4;
    private const int FirstTag = 0xE0020;
    private const int CancelTag = 0xE007F;

    /// <summary>Default_Ignorable_Code_Point (Unicode DerivedCoreProperties.txt) and blank-looking letters.</summary>
    private static readonly (int First, int Last)[] InvisibleRanges =
    [
        (0x00AD, 0x00AD), (0x034F, 0x034F), (0x061C, 0x061C), (0x115F, 0x1160), (0x17B4, 0x17B5), (0x180B, 0x180F),
        (0x200B, 0x200F), (0x202A, 0x202E), (0x2060, 0x206F), (0x2800, 0x2800), (0x3164, 0x3164), (0xFE00, 0xFE0F),
        (0xFEFF, 0xFEFF), (0xFFA0, 0xFFA0), (0xFFF0, 0xFFF8), (0x1BCA0, 0x1BCA3), (0x1D173, 0x1D17A), (0xE0000, 0xE0FFF)
    ];

    public static bool HasHiddenCharacters(string text)
    {
        var previous = 0;
        var hasVisible = false;
        foreach (var rune in text.EnumerateRunes())
        {
            if (IsHidden(rune, previous)) return true;
            hasVisible |= !Rune.IsWhiteSpace(rune) && !IsAllowedJoiner(rune.Value) && !IsTag(rune.Value);
            previous = rune.Value;
        }
        return !hasVisible;
    }

    private static bool IsHidden(Rune rune, int previous)
    {
        var category = Rune.GetUnicodeCategory(rune);
        if (category is UnicodeCategory.Control or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator)
            return true;
        if (IsAllowedJoiner(rune.Value)) return false;
        if (IsTag(rune.Value)) return !(previous == WavingBlackFlag || IsTag(previous));
        return InvisibleRanges.Any(range => rune.Value >= range.First && rune.Value <= range.Last);
    }

    private static bool IsAllowedJoiner(int codePoint) =>
        codePoint is ZeroWidthNonJoiner or ZeroWidthJoiner or TextVariationSelector or EmojiVariationSelector;

    private static bool IsTag(int codePoint) => codePoint is >= FirstTag and <= CancelTag;
}
