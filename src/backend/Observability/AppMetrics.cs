using System.Diagnostics.Metrics;

namespace DailyChallenges.Observability;

/// <summary>
/// The app's own metrics, next to the HTTP, EF Core and runtime metrics the instrumentation records.
/// Tags stay low-cardinality (an outcome, a game id), never a user.
/// </summary>
public sealed class AppMetrics
{
    public const string MeterName = "DailyChallenges";

    private readonly Counter<long> _scoringRuns;
    private readonly Counter<long> _scoringDaysClosed;
    private readonly Counter<long> _submissionsCreated;

    public AppMetrics(IMeterFactory meterFactory)
    {
        var meter = meterFactory.Create(MeterName);
        _scoringRuns = meter.CreateCounter<long>("dailychallenges.scoring.runs", "{run}",
            "Scoring runs by outcome: closed (closed at least one day), nothing_due or failed.");
        _scoringDaysClosed = meter.CreateCounter<long>("dailychallenges.scoring.days_closed", "{day}",
            "Scoring days finalized, one per game and day.");
        _submissionsCreated = meter.CreateCounter<long>("dailychallenges.submissions.created", "{submission}",
            "Submissions created, by game.");
    }

    /// <summary>A failure wins over closed days: a run that closed some days but failed on another counts as failed.</summary>
    public void RecordScoringRun(ScoringRunResult result)
    {
        _scoringRuns.Add(1, new KeyValuePair<string, object?>("outcome", result.Outcome));
        if (result.DaysClosed > 0)
            _scoringDaysClosed.Add(result.DaysClosed);
    }

    public void RecordSubmissionCreated(int gameId) =>
        _submissionsCreated.Add(1, new KeyValuePair<string, object?>("game.id", gameId));
}

/// <summary>What one scoring run did: how many days it closed and whether any game or day failed.</summary>
public sealed record ScoringRunResult(int DaysClosed, bool HasFailed)
{
    public static readonly ScoringRunResult Failed = new(0, true);

    public string Outcome => HasFailed ? "failed" : DaysClosed > 0 ? "closed" : "nothing_due";

    public ScoringRunResult Add(ScoringRunResult other) => new(DaysClosed + other.DaysClosed, HasFailed || other.HasFailed);
}
