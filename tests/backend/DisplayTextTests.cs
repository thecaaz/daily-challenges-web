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
    [InlineData("1\uFE0F\u20E3 keycap")]
    [InlineData("葛\uDB40\uDD00飾区")]
    [InlineData("≩\uFE00 math")]
    [InlineData("ᠠ\u180Bᠡ")]
    [InlineData("⠓⠑⠇⠇⠕\u2800⠺⠕⠗⠇⠙")]
    [InlineData("\uD83D\uDFE9\u2B1B grid")]
    [InlineData("Café\u0301 accent")]
    [InlineData("\uD83C\uDFF4\uDB40\uDC67\uDB40\uDC62\uDB40\uDC73\uDB40\uDC63\uDB40\uDC74\uDB40\uDC7F Scotland")]
    [InlineData("\uD83C\uDFF3\uFE0F\u200D\uD83C\uDF08 rainbow")]
    [InlineData("हि\u094D\u200Dन्दी")]
    public void Real_text_with_emoji_sequences_variation_sequences_and_joiner_scripts_is_allowed(string text) =>
        Assert.False(DisplayText.HasHiddenCharacters(text));

    [Theory]
    [InlineData("\u202Enimda yb detivni")]
    [InlineData("Admin\u2066 notice\u2069")]
    [InlineData("Quiz\u200BClub")]
    [InlineData("\uFEFFQuiz Club")]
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
    [InlineData("Club\uD83C\uDFF4\uDB40\uDC61\uDB40\uDC64\uDB40\uDC6D\uDB40\uDC69\uDB40\uDC6E")]
    [InlineData("\uD83C\uDFF4\uDB40\uDC7F")]
    [InlineData("Club\uFFF9secret\uFFFAx\uFFFB")]
    [InlineData("\uD80D\uDC30x")]
    [InlineData("\uE000")]
    [InlineData("\uFFFF")]
    [InlineData("\u0301")]
    [InlineData("\uFE0FClub")]
    [InlineData("Bob\u200C\uDB40\uDD00\u200C\uDB40\uDD00\u200C\uDB40\uDD00")]
    [InlineData("Bob\u200D\uFE0F")]
    [InlineData("Ali\u200Dce")]
    [InlineData("Café\uFE00")]
    [InlineData("Zoë\uFE0F")]
    [InlineData("\uD834\uDD59")]
    [InlineData("Alice\u2800\u2800⠁x")]
    [InlineData("\uD83C\uDFF4\uDB40\uDC61\uDB40\uDC7F flag")]
    [InlineData("line one" + "\x2028" + "line two")]
    public void Invisible_direction_changing_ill_formed_and_blank_text_is_refused(string text) =>
        Assert.True(DisplayText.HasHiddenCharacters(text));

    /// <summary>Built in code: xUnit's test-data serialization would replace a lone surrogate.</summary>
    [Fact]
    public void Ill_formed_utf16_is_refused() =>
        Assert.True(DisplayText.HasHiddenCharacters(new string([(char)0xD800]) + "Club"));
}
