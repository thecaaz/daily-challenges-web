using System.Globalization;

namespace DailyChallenges.Services;

/// <summary>
/// Rules for text one user writes and others read (league names, score text). It may not contain characters that
/// are invisible or change how the text around them reads: control characters, line and paragraph separators,
/// bidirectional controls (which can reverse the rest of a sentence, e.g. of a notification) and zero-width
/// spaces, word joiners or a BOM (which make two different names look identical). ZWJ and ZWNJ stay allowed:
/// emoji sequences and some scripts need them.
/// </summary>
public static class DisplayText
{
    private static readonly HashSet<char> HiddenFormatCharacters =
    [
        '\u00AD', '\u061C', '\u180E', '\u200B', '\u200E', '\u200F',
        '\u202A', '\u202B', '\u202C', '\u202D', '\u202E',
        '\u2060', '\u2061', '\u2062', '\u2063', '\u2064',
        '\u2066', '\u2067', '\u2068', '\u2069', '\uFEFF'
    ];

    public static bool HasHiddenCharacters(string text) => text.Any(IsHidden);

    private static bool IsHidden(char character) =>
        char.GetUnicodeCategory(character) is UnicodeCategory.Control or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator
        || HiddenFormatCharacters.Contains(character);
}
