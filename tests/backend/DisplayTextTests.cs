using DailyChallenges.Services;

namespace DailyChallenges.Tests;

public class DisplayTextTests
{
    [Theory]
    [InlineData("Friday Quiz Club")]
    [InlineData("Ölkännchen ✨")]
    [InlineData("\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67 family league")]
    [InlineData("می\u200Cخواهم")]
    [InlineData("12,345 points \uD83C\uDF89")]
    [InlineData("❤\uFE0F hearts")]
    [InlineData("\uD83C\uDFF4\uDB40\uDC67\uDB40\uDC62\uDB40\uDC65\uDB40\uDC6E\uDB40\uDC67\uDB40\uDC7F England")]
    public void Ordinary_text_emoji_sequences_and_scripts_needing_joiners_are_allowed(string text) =>
        Assert.False(DisplayText.HasHiddenCharacters(text));

    [Theory]
    [InlineData("\u202Enimda yb detivni")]
    [InlineData("Admin\u2066 notice\u2069")]
    [InlineData("Quiz\u200BClub")]
    [InlineData("\uFEFFQuiz Club")]
    [InlineData("line one" + "\x2028" + "line two")]
    [InlineData("tab\tseparated")]
    [InlineData("bell\u0007")]
    [InlineData("Team\uFE00")]
    [InlineData("Te\u034Fam")]
    [InlineData("\u3164")]
    [InlineData("\u2800\u2800")]
    [InlineData("Club\uFFA0")]
    [InlineData("Club\u206A")]
    [InlineData("Club\uDB40\uDC41")]
    [InlineData("\u200D")]
    public void Invisible_direction_changing_and_blank_text_is_refused(string text) =>
        Assert.True(DisplayText.HasHiddenCharacters(text));
}
