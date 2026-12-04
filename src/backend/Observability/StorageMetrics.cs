using System.Diagnostics.Metrics;
using DailyChallenges.Data;
using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.Observability;

/// <summary>
/// Disk usage, read each time metrics are collected: the SQLite files (database, WAL and shared memory),
/// the free and total space of the volume they live on, and, when <c>Telemetry:DataPath</c> points at the
/// telemetry stack's data, how much of the disk telemetry takes. A filling disk shows up before writes fail.
/// Nothing is reported for an in-memory database or a path that does not exist.
/// </summary>
public sealed class StorageMetrics
{
    public const string TelemetryDataPathKey = "Telemetry:DataPath";

    private static readonly string[] SqliteFileSuffixes = ["", "-wal", "-shm"];

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly string? _telemetryDataPath;

    public StorageMetrics(IMeterFactory meterFactory, IServiceScopeFactory scopeFactory, IConfiguration configuration)
    {
        _scopeFactory = scopeFactory;
        _telemetryDataPath = configuration[TelemetryDataPathKey];

        var meter = meterFactory.Create(AppMetrics.MeterName);
        meter.CreateObservableGauge("dailychallenges.storage.database.size", GetDatabaseBytes, "By",
            "Size of the SQLite database files.");
        meter.CreateObservableGauge("dailychallenges.storage.volume.free", () => GetVolumeBytes(drive => drive.AvailableFreeSpace), "By",
            "Free space on the volume that holds the database.");
        meter.CreateObservableGauge("dailychallenges.storage.volume.size", () => GetVolumeBytes(drive => drive.TotalSize), "By",
            "Total size of the volume that holds the database.");
        meter.CreateObservableGauge("dailychallenges.storage.telemetry.size", GetTelemetryBytes, "By",
            "Size of the stored logs, metrics and traces.");
    }

    private IEnumerable<Measurement<long>> GetDatabaseBytes()
    {
        if (GetDatabasePath() is not string path) return [];

        var bytes = SqliteFileSuffixes.Select(suffix => new FileInfo(path + suffix)).Where(file => file.Exists).Sum(file => file.Length);
        return [new Measurement<long>(bytes)];
    }

    private IEnumerable<Measurement<long>> GetVolumeBytes(Func<DriveInfo, long> measure)
    {
        if (GetDatabasePath() is not string path) return [];

        return [new Measurement<long>(measure(new DriveInfo(Path.GetDirectoryName(path)!)))];
    }

    private IEnumerable<Measurement<long>> GetTelemetryBytes()
    {
        if (string.IsNullOrEmpty(_telemetryDataPath) || !Directory.Exists(_telemetryDataPath)) return [];

        var files = new DirectoryInfo(_telemetryDataPath).EnumerateFiles("*", new EnumerationOptions
        {
            RecurseSubdirectories = true,
            IgnoreInaccessible = true,
        });
        return [new Measurement<long>(files.Sum(file => file.Length))];
    }

    private string? GetDatabasePath()
    {
        using var scope = _scopeFactory.CreateScope();
        var dataSource = scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.GetDbConnection().DataSource;
        return !string.IsNullOrEmpty(dataSource) && File.Exists(dataSource) ? Path.GetFullPath(dataSource) : null;
    }
}
