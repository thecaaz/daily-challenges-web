using DailyChallenges.Services;

namespace DailyChallenges.Tests;

public class DisplayTextTests
{
    [Theory]
    [InlineData("Friday Quiz Club")]
    [InlineData("Ölkännchen ✨")]
    [InlineData("👨\u200D👩\u200D👧 family league")]
    [InlineData("می\u200Cخواهم")]
    [InlineData("12,345 points 🎉")]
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
    public void Invisible_and_direction_changing_characters_are_hidden_characters(string text) =>
        Assert.True(DisplayText.HasHiddenCharacters(text));
}
