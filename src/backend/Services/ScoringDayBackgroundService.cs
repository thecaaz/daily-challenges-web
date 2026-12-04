using DailyChallenges.Data;
using DailyChallenges.Observability;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;

namespace DailyChallenges.Services;

/// <summary>
/// Finalizes ended scoring days every <see cref="TickInterval"/>, at most hourly empties the WAL file (see
/// <see cref="WalCheckpoint"/>) and, at most hourly, purges expired revoked
/// refresh tokens. This is a boundary: a failure is logged and retried on the next tick instead of
/// stopping the service. Every game and every day gets its own DI scope (and DbContext), so one failure
/// cannot poison the others. Every finalization run is counted by outcome (see <see cref="AppMetrics"/>), so
/// a run that never happens shows up as silence on all outcomes.
/// </summary>
public sealed class ScoringDayBackgroundService(
    IServiceScopeFactory scopeFactory,
    ILogger<ScoringDayBackgroundService> logger,
    TimeProvider time,
    AppMetrics metrics) : BackgroundService
{
    /// <summary>At most this many days are finalized per game per tick, so a long outage catches up gradually.</summary>
    public const int MaxDaysPerTick = 14;

    /// <summary>
    /// How far back every tick looks for un-finalized ended days (e.g. a day un-finalized by an admin
    /// edit/delete whose re-finalization failed). Never before the game's first submission day.
    /// </summary>
    public const int GapScanDays = 90;

    private static readonly TimeSpan TickInterval = TimeSpan.FromSeconds(60);
    private static readonly TimeSpan RevokedTokenPurgeInterval = TimeSpan.FromHours(1);
    private static readonly TimeSpan WalTruncationInterval = TimeSpan.FromHours(1);
    private DateTimeOffset _lastRevokedTokenPurge = DateTimeOffset.MinValue;
    private DateTimeOffset _lastWalTruncation = DateTimeOffset.MinValue;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("ScoringDayBackgroundService started");

        while (!stoppingToken.IsCancellationRequested)
        {
            await RunFinalizationTickAsync(stoppingToken);
            await PurgeRevokedTokensIfDueAsync(stoppingToken);
            await TruncateWalIfDueAsync(stoppingToken);
            if (!await WaitForNextTickAsync(stoppingToken)) break;
        }
    }

    /// <summary>
    /// One tick: for every game, finalize each ended scoring day that is not finalized yet, oldest first
    /// (at most <see cref="MaxDaysPerTick"/> per game, within <see cref="ScoringDayCatchUpWindow"/>).
    /// </summary>
    /// <returns>How many days were closed and whether any game or day failed.</returns>
    public async Task<ScoringRunResult> ProcessAllGamesAsync(CancellationToken ct)
    {
        var result = new ScoringRunResult(0, false);
        foreach (var game in await GetGamesAsync(ct))
        {
            if (ct.IsCancellationRequested) break;

            try
            {
                result = result.Add(await FinalizeEndedDaysAsync(game.Id, game.ResetTime, ct));
            }
            catch (Exception ex) when (!IsShutdown(ex, ct))
            {
                logger.LogError(ex, "Error finalizing scoring days for game {GameId} ({GameName})", game.Id, game.Name);
                result = result.Add(ScoringRunResult.Failed);
            }
        }
        return result;
    }

    /// <summary>
    /// Deletes revoked refresh tokens that can't be replayed any more: expired longer ago than the refresh
    /// reader's clock skew. Purging one still inside the skew would make it acceptable again.
    /// </summary>
    public async Task<int> PurgeExpiredRevokedTokensAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var sessions = scope.ServiceProvider.GetRequiredService<ISessionRepository>();
        var noLongerAcceptedBefore = time.GetUtcNow().UtcDateTime - RefreshTokenReader.ClockSkew;
        var purged = await sessions.DeleteExpiredRevocationsAsync(noLongerAcceptedBefore, ct);
        if (purged > 0)
            logger.LogInformation("Purged {Count} expired revoked refresh tokens", purged);
        return purged;
    }

    /// <summary>Empties the WAL file; the hourly maintenance calls it so no request ever pays for it.</summary>
    public async Task TruncateWalAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        await WalCheckpoint.TruncateAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), ct);
    }

    private async Task TruncateWalIfDueAsync(CancellationToken stoppingToken)
    {
        if (time.GetUtcNow() - _lastWalTruncation < WalTruncationInterval) return;

        try
        {
            await TruncateWalAsync(stoppingToken);
            _lastWalTruncation = time.GetUtcNow();
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Error truncating the WAL file");
        }
    }

    private async Task RunFinalizationTickAsync(CancellationToken stoppingToken)
    {
        try
        {
            metrics.RecordScoringRun(await ProcessAllGamesAsync(stoppingToken));
        }
        catch (Exception ex) when (!IsShutdown(ex, stoppingToken))
        {
            logger.LogError(ex, "Unhandled error in ScoringDayBackgroundService tick");
            metrics.RecordScoringRun(ScoringRunResult.Failed);
        }
    }

    private async Task PurgeRevokedTokensIfDueAsync(CancellationToken stoppingToken)
    {
        if (time.GetUtcNow() - _lastRevokedTokenPurge < RevokedTokenPurgeInterval) return;

        try
        {
            await PurgeExpiredRevokedTokensAsync(stoppingToken);
            _lastRevokedTokenPurge = time.GetUtcNow();
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Error purging expired revoked refresh tokens");
        }
    }

    /// <returns>False when the service is stopping.</returns>
    private async Task<bool> WaitForNextTickAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TickInterval, time, stoppingToken);
            return true;
        }
        catch (OperationCanceledException)
        {
            return false;
        }
    }

    private async Task<List<(int Id, string Name, TimeSpan ResetTime)>> GetGamesAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var games = await scope.ServiceProvider.GetRequiredService<IGameRepository>().GetAllAsync(ct);
        return games.Select(g => (g.Id, g.Name, g.ResetTime)).ToList();
    }

    /// <summary>
    /// Stops at the first failing day so days are finalized in order; the next tick retries it.
    /// The finalizer is idempotent, so a day raced by another finalization is harmless.
    /// </summary>
    private async Task<ScoringRunResult> FinalizeEndedDaysAsync(int gameId, TimeSpan resetTime, CancellationToken ct)
    {
        var currentDay = ScoringDayCalculator.GetCurrentScoringDay(resetTime, time.GetUtcNow().UtcDateTime).Date;
        var window = await GetCatchUpWindowAsync(gameId, currentDay, ct);
        if (window == null) return new ScoringRunResult(0, false);

        var daysClosed = 0;
        foreach (var day in await GetDaysToFinalizeAsync(gameId, window, ct))
        {
            if (ct.IsCancellationRequested) break;
            if (!await TryFinalizeDayAsync(gameId, day, ct)) return new ScoringRunResult(daysClosed, true);
            daysClosed++;
        }
        return new ScoringRunResult(daysClosed, false);
    }

    /// <summary>Null when the game has no submissions (nothing to finalize) or no ended day is in the window.</summary>
    private async Task<ScoringDayCatchUpWindow?> GetCatchUpWindowAsync(int gameId, DateTime currentDay, CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var lastFinalizedDay = await scope.ServiceProvider.GetRequiredService<IScoringDayResultRepository>().GetLastFinalizedDayAsync(gameId, ct);
        var firstSubmissionDay = await scope.ServiceProvider.GetRequiredService<ISubmissionRepository>().GetFirstScoringDayAsync(gameId, ct);
        if (firstSubmissionDay is not DateTime firstDay) return null;

        return ScoringDayCatchUpWindow.For(currentDay, lastFinalizedDay, firstDay, GapScanDays);
    }

    private async Task<List<DateTime>> GetDaysToFinalizeAsync(int gameId, ScoringDayCatchUpWindow window, CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var finalizedDays = await scope.ServiceProvider.GetRequiredService<IScoringDayResultRepository>()
            .GetFinalizedDaysAsync(gameId, window.FirstDay, window.LastDay, ct);
        return window.UnfinalizedDays(finalizedDays.ToHashSet()).Take(MaxDaysPerTick).ToList();
    }

    /// <returns>False when the day failed (the error is logged).</returns>
    private async Task<bool> TryFinalizeDayAsync(int gameId, DateTime day, CancellationToken ct)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            await scope.ServiceProvider.GetRequiredService<IScoringDayFinalizerService>().FinalizeScoringDayAsync(gameId, day, ct);
            return true;
        }
        catch (Exception ex) when (!IsShutdown(ex, ct))
        {
            logger.LogError(ex, "Error finalizing scoring day {Day} for game {GameId}", ScoringDayCalculator.FormatScoringDay(day), gameId);
            return false;
        }
    }

    private static bool IsShutdown(Exception ex, CancellationToken ct) =>
        ex is OperationCanceledException && ct.IsCancellationRequested;
}
