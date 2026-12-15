using System.Diagnostics.Metrics;
using DailyChallenges.Data;
using Microsoft.EntityFrameworkCore;

namespace DailyChallenges.Observability;

/// <summary>
/// Disk usage, read each time metrics are collected: the database's size as Postgres reports it, the free and total
/// space of the volume Postgres stores its data on (when <c>Storage:DatabaseVolumePath</c> points at a read-only mount
/// of it) and, when <c>Telemetry:DataPath</c> points at the telemetry stack's data, how much of the disk telemetry takes.
/// A filling disk shows up before writes fail. Nothing is reported for a path that does not exist.
/// </summary>
public sealed class StorageMetrics
{
    public const string DatabaseVolumePathKey = "Storage:DatabaseVolumePath";
    public const string TelemetryDataPathKey = "Telemetry:DataPath";

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly string? _databaseVolumePath;
    private readonly string? _telemetryDataPath;

    public StorageMetrics(IMeterFactory meterFactory, IServiceScopeFactory scopeFactory, IConfiguration configuration)
    {
        _scopeFactory = scopeFactory;
        _databaseVolumePath = configuration[DatabaseVolumePathKey];
        _telemetryDataPath = configuration[TelemetryDataPathKey];

        var meter = meterFactory.Create(AppMetrics.MeterName);
        meter.CreateObservableGauge("dailychallenges.storage.database.size", GetDatabaseBytes, "By",
            "Size of the database, as Postgres reports it.");
        meter.CreateObservableGauge("dailychallenges.storage.volume.free", () => GetVolumeBytes(drive => drive.AvailableFreeSpace), "By",
            "Free space on the volume that holds the database.");
        meter.CreateObservableGauge("dailychallenges.storage.volume.size", () => GetVolumeBytes(drive => drive.TotalSize), "By",
            "Total size of the volume that holds the database.");
        meter.CreateObservableGauge("dailychallenges.storage.telemetry.size", GetTelemetryBytes, "By",
            "Size of the stored logs, metrics and traces.");
    }

    private IEnumerable<Measurement<long>> GetDatabaseBytes()
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var bytes = db.Database.SqlQuery<long>($"SELECT pg_database_size(current_database()) AS \"Value\"").Single();
        return [new Measurement<long>(bytes)];
    }

    private IEnumerable<Measurement<long>> GetVolumeBytes(Func<DriveInfo, long> measure)
    {
        if (string.IsNullOrEmpty(_databaseVolumePath) || !Directory.Exists(_databaseVolumePath)) return [];

        return [new Measurement<long>(measure(new DriveInfo(_databaseVolumePath)))];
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
}
