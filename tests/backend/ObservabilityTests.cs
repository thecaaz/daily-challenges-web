using System.Diagnostics;
using DailyChallenges.Observability;
using Xunit;

namespace DailyChallenges.Tests;

public class ObservabilityTests
{
    [Theory]
    [InlineData("api/users/{id}/profile")]
    [InlineData("api/admin/users/{id}/xp")]
    [InlineData("api/friends/status/{targetUserId:int}")]
    [InlineData("api/leagues/join/{token}")]
    [InlineData("api/Submissions/{id}/screenshot")]
    [InlineData("api/Notifications/{id}/read")]
    public void RouteValueRedactor_HiddenRoute_KeepsTheTemplateAsPathAndDropsTheQuery(string route)
    {
        using var span = new Activity("request").SetTag("http.route", route).SetTag("url.path", "/api/concrete/9").SetTag("url.query", "?a=1");

        new RouteValueRedactor().OnEnd(span);

        Assert.Equal("/" + route, span.GetTagItem("url.path"));
        Assert.Null(span.GetTagItem("url.query"));
    }

    [Theory]
    [InlineData("api/games/{id}")]
    [InlineData("api/Submissions/game/{gameId}")]
    public void RouteValueRedactor_OtherRoute_KeepsItsValues(string route)
    {
        using var span = new Activity("request").SetTag("http.route", route).SetTag("url.path", "/api/games/4");

        new RouteValueRedactor().OnEnd(span);

        Assert.Equal("/api/games/4", span.GetTagItem("url.path"));
    }

    [Fact]
    public void PersonalDataSpanFilter_DropsPersonalAttributesAndKeepsTheRest()
    {
        using var span = new Activity("request")
            .SetTag("client.address", "203.0.113.7")
            .SetTag("db.query.parameter.@p0", "alice@example.com")
            .SetTag("UserId", 9)
            .SetTag("http.route", "api/games/{id}")
            .SetTag("db.query.text", "SELECT 1");

        new PersonalDataSpanFilter().OnEnd(span);

        Assert.Equal(["http.route", "db.query.text"], span.TagObjects.Select(tag => tag.Key));
    }

    [Theory]
    [InlineData("userid", true)]
    [InlineData("Winner", true)]
    [InlineData("DB.QUERY.PARAMETER.name", true)]
    [InlineData("GameId", false)]
    [InlineData("http.route", false)]
    public void PersonalDataAttributes_IsPersonal_MatchesNamesCaseInsensitively(string name, bool expected)
    {
        Assert.Equal(expected, PersonalDataAttributes.IsPersonal(name));
    }

    [Theory]
    [InlineData("SELECT \"f\".\"GameId\"\nFROM \"Favorites\" AS \"f\"\nWHERE \"f\".\"UserId\" = @userId", "SELECT Favorites")]
    [InlineData("INSERT INTO \"Submissions\" (\"GameId\") VALUES (@p0) RETURNING \"Id\";", "INSERT Submissions")]
    [InlineData("UPDATE \"Users\" SET \"TotalXp\" = @p0 WHERE \"Id\" = @p1;", "UPDATE Users")]
    [InlineData("DELETE FROM \"RevokedRefreshTokens\" WHERE \"ExpiresAt\" < @now", "DELETE RevokedRefreshTokens")]
    [InlineData("SELECT COUNT(*) FROM \"sqlite_master\" WHERE \"name\" = '__EFMigrationsHistory'", "SELECT sqlite_master")]
    [InlineData("PRAGMA wal_checkpoint(TRUNCATE);", "PRAGMA")]
    public void QuerySummary_For_NamesTheOperationAndMainTable(string sql, string expected)
    {
        Assert.Equal(expected, QuerySummary.For(sql));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("   ")]
    [InlineData("not sql")]
    public void QuerySummary_For_ReturnsNullWithoutAStatement(string? sql)
    {
        Assert.Null(QuerySummary.For(sql));
    }

    [Theory]
    [InlineData(0, false, "nothing_due")]
    [InlineData(2, false, "closed")]
    [InlineData(2, true, "failed")]
    [InlineData(0, true, "failed")]
    public void ScoringRunResult_Outcome_LetsAFailureWinOverClosedDays(int daysClosed, bool hasFailed, string expected)
    {
        Assert.Equal(expected, new ScoringRunResult(daysClosed, hasFailed).Outcome);
    }

    [Fact]
    public void ScoringRunResult_Add_SumsDaysAndKeepsAnyFailure()
    {
        var combined = new ScoringRunResult(1, false).Add(new ScoringRunResult(2, true));

        Assert.Equal(new ScoringRunResult(3, true), combined);
    }
}
