using DailyChallenges.Data;
using DailyChallenges.Observability;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace DailyChallenges.Startup;

/// <summary>
/// Health endpoints, and logs, metrics and traces through OpenTelemetry. Telemetry is only sent when
/// <c>OTEL_EXPORTER_OTLP_ENDPOINT</c> is set; without it (local runs, tests) it is still recorded but
/// goes nowhere. Personal data is removed before export (see <see cref="PersonalDataAttributes"/>), and
/// health probes are neither traced nor counted in the HTTP metrics, so they don't drown real traffic.
/// </summary>
public static class ObservabilityExtensions
{
    public const string ServiceName = "daily-challenges-backend";
    public const string LivePath = "/api/health/live";
    public const string ReadyPath = "/api/health/ready";

    private const string OtlpEndpointKey = "OTEL_EXPORTER_OTLP_ENDPOINT";
    private const string SemanticConventionsKey = "OTEL_SEMCONV_STABILITY_OPT_IN";
    private const string CurrentDatabaseConventions = "database";
    private const string ReadyTag = "ready";
    private const string HealthPathPrefix = "/api/health";
    private static readonly string[] RuntimeAndDataMeters = ["System.Runtime", "Microsoft.EntityFrameworkCore"];

    public static WebApplicationBuilder AddObservability(this WebApplicationBuilder builder)
    {
        var exportsTelemetry = !string.IsNullOrWhiteSpace(builder.Configuration[OtlpEndpointKey]);
        UseCurrentDatabaseConventions();

        builder.Services.AddSingleton<AppMetrics>();
        builder.Services.AddSingleton<StorageMetrics>();
        builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>(tags: [ReadyTag]);

        builder.Logging.AddOpenTelemetry(logging =>
        {
            logging.IncludeFormattedMessage = false;
            logging.IncludeScopes = false;
            logging.AddProcessor(new PersonalDataLogFilter());
            if (exportsTelemetry) logging.AddOtlpExporter();
        });

        builder.Services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(ServiceName))
            .WithTracing(tracing =>
            {
                tracing
                    .AddAspNetCoreInstrumentation(options => options.Filter = context => !IsHealthProbe(context.Request.Path))
                    .AddHttpClientInstrumentation()
                    .AddEntityFrameworkCoreInstrumentation(options => options.EnrichWithIDbCommand = (span, command) => QuerySummary.Apply(span, command.CommandText))
                    .AddProcessor(new RouteValueRedactor())
                    .AddProcessor(new PersonalDataSpanFilter());
                if (exportsTelemetry) tracing.AddOtlpExporter();
            })
            .WithMetrics(metrics =>
            {
                metrics
                    .AddAspNetCoreInstrumentation()
                    .AddHttpClientInstrumentation()
                    .AddMeter(RuntimeAndDataMeters)
                    .AddMeter(AppMetrics.MeterName)
                    .AddInstrumentation(services => services.GetRequiredService<StorageMetrics>());
                if (exportsTelemetry) metrics.AddOtlpExporter();
            });

        return builder;
    }

    /// <summary>
    /// <c>/api/health/live</c> answers as long as the process serves requests, without checking anything, so a
    /// database outage never restarts the container. <c>/api/health/ready</c> also checks the database.
    /// Both answer "Healthy" (200) or "Unhealthy" (503) and nothing more, so they are open to anonymous callers
    /// despite the sign-in-by-default policy. They are under <c>/api</c> so the frontend's nginx proxies them,
    /// and a check from outside covers Caddy, nginx and the backend at once.
    /// </summary>
    public static WebApplication MapHealthEndpoints(this WebApplication app)
    {
        app.MapHealthChecks(LivePath, new HealthCheckOptions { Predicate = _ => false }).DisableHttpMetrics().AllowAnonymous();
        app.MapHealthChecks(ReadyPath, new HealthCheckOptions { Predicate = check => check.Tags.Contains(ReadyTag) }).DisableHttpMetrics().AllowAnonymous();
        return app;
    }

    private static bool IsHealthProbe(PathString path) => path.StartsWithSegments(HealthPathPrefix);

    /// <summary>
    /// The current database conventions name a query span by what it does ("SELECT Submissions") instead of
    /// the database ("main"), so Tempo's span metrics tell the queries apart. The query text stays, as
    /// <c>db.query.text</c>, with placeholders instead of values. The EF Core instrumentation reads this switch
    /// only from the environment, not from the app's configuration, so it is set there, unless already set.
    /// </summary>
    private static void UseCurrentDatabaseConventions()
    {
        if (Environment.GetEnvironmentVariable(SemanticConventionsKey) is null)
            Environment.SetEnvironmentVariable(SemanticConventionsKey, CurrentDatabaseConventions);
    }
}
