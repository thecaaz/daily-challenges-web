using System.Diagnostics;
using System.Net;
using DailyChallenges.IntegrationTests.Infrastructure;
using DailyChallenges.Startup;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Trace;
using Xunit;

namespace DailyChallenges.IntegrationTests;

public class ObservabilityApiTests : IClassFixture<TelemetryCapturingApiFactory>
{
    private static readonly TimeSpan ExportWait = TimeSpan.FromSeconds(5);

    private readonly TelemetryCapturingApiFactory _factory;

    public ObservabilityApiTests(TelemetryCapturingApiFactory factory) => _factory = factory;

    [Theory]
    [InlineData(ObservabilityExtensions.LivePath)]
    [InlineData(ObservabilityExtensions.ReadyPath)]
    public async Task Health_endpoints_answer_healthy_without_signing_in(string path)
    {
        var response = await _factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Health_probes_are_not_traced()
    {
        await _factory.CreateClient().GetAsync(ObservabilityExtensions.ReadyPath);
        await _factory.CreateClient().GetAsync("/api/games/424242");

        await WaitForSpanAsync("/api/games/424242");
        Assert.DoesNotContain(_factory.Spans.ToArray(), span => Equals(span.GetTagItem("url.path"), ObservabilityExtensions.ReadyPath));
    }

    [Fact]
    public async Task A_user_route_is_exported_with_its_template_instead_of_the_user_id()
    {
        await _factory.CreateClient().GetAsync("/api/users/31337/profile?tab=stats");

        var span = await WaitForSpanAsync("/api/users/{id}/profile");
        Assert.Null(span.GetTagItem("url.query"));
        Assert.DoesNotContain(_factory.Spans.ToArray(), exported => exported.TagObjects.Any(tag => tag.Value?.ToString()?.Contains("31337") == true));
    }

    [Fact]
    public async Task A_game_route_keeps_its_id_and_no_span_carries_the_client_address()
    {
        await _factory.CreateClient().GetAsync("/api/games/777");

        var span = await WaitForSpanAsync("/api/games/777");
        Assert.Equal("api/games/{id}", (string?)span.GetTagItem("http.route"), ignoreCase: true);
        Assert.DoesNotContain(_factory.Spans.ToArray(), exported => exported.GetTagItem("client.address") != null);
    }

    [Fact]
    public async Task A_query_span_is_named_by_its_operation_and_keeps_its_text_without_values()
    {
        await _factory.CreateClient().GetAsync("/api/games/4242");

        var query = await WaitForSpanAsync(span => span.GetTagItem("db.query.text") is string text && text.Contains("FROM \"Games\"") && text.Contains("@"));
        Assert.Equal("SELECT Games", query.DisplayName);
        Assert.DoesNotContain("4242", (string)query.GetTagItem("db.query.text")!);
    }

    [Fact]
    public void A_log_line_is_exported_with_its_template_and_without_personal_attributes()
    {
        var logger = _factory.Services.GetRequiredService<ILoggerFactory>().CreateLogger("ObservabilityTest");

        logger.LogWarning("User {UserId} did {Action}", 31337, "something");

        var attributes = Assert.Single(_factory.Logs, log => log.Any(attribute => attribute.Value?.ToString() == "something"));
        Assert.DoesNotContain(attributes, attribute => attribute.Key == "UserId");
        Assert.Contains(attributes, attribute => attribute.Key == "{OriginalFormat}" && Equals(attribute.Value, "User {UserId} did {Action}"));
    }

    private Task<Activity> WaitForSpanAsync(string path) =>
        WaitForSpanAsync(exported => Equals(exported.GetTagItem("url.path"), path));

    private async Task<Activity> WaitForSpanAsync(Func<Activity, bool> matches)
    {
        var deadline = DateTime.UtcNow + ExportWait;
        while (DateTime.UtcNow < deadline)
        {
            var span = _factory.Spans.ToArray().FirstOrDefault(matches);
            if (span != null) return span;
            await Task.Delay(20);
        }
        throw new TimeoutException("No matching span among: " + string.Join("; ", _factory.Spans.ToArray().TakeLast(5)
            .Select(span => span.DisplayName + " [" + string.Join(", ", span.TagObjects.Select(tag => tag.Key)) + "]")));
    }
}

/// <summary>Captures what would be exported: spans after the redaction processors, and each log record's attributes after the personal-data filter.</summary>
public sealed class TelemetryCapturingApiFactory : ApiFactory
{
    public List<Activity> Spans { get; } = [];
    public List<KeyValuePair<string, object?>[]> Logs { get; } = [];

    protected override void ConfigureServices(IServiceCollection services)
    {
        services.ConfigureOpenTelemetryTracerProvider(tracing => tracing.AddInMemoryExporter(Spans));
        services.ConfigureOpenTelemetryLoggerProvider(logging => logging.AddProcessor(new AttributeCapture(Logs)));
    }

    private sealed class AttributeCapture(List<KeyValuePair<string, object?>[]> logs) : BaseProcessor<LogRecord>
    {
        public override void OnEnd(LogRecord record)
        {
            lock (logs) logs.Add(record.Attributes?.ToArray() ?? []);
        }
    }
}
