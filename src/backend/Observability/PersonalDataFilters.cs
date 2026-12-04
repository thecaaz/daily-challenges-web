using System.Diagnostics;
using OpenTelemetry;
using OpenTelemetry.Logs;

namespace DailyChallenges.Observability;

/// <summary>Drops personal attributes (see <see cref="PersonalDataAttributes"/>) from every span before it is exported.</summary>
public sealed class PersonalDataSpanFilter : BaseProcessor<Activity>
{
    public override void OnEnd(Activity activity)
    {
        var personalNames = activity.TagObjects.Select(tag => tag.Key).Where(PersonalDataAttributes.IsPersonal).ToList();
        foreach (var name in personalNames)
            activity.SetTag(name, null);
    }
}

/// <summary>
/// Drops personal attributes (see <see cref="PersonalDataAttributes"/>) from every log record before it is exported.
/// The record's body is its message template, never the formatted message, so dropped values do not leak through it.
/// </summary>
public sealed class PersonalDataLogFilter : BaseProcessor<LogRecord>
{
    public override void OnEnd(LogRecord record)
    {
        if (record.Attributes is not { } attributes || !attributes.Any(attribute => PersonalDataAttributes.IsPersonal(attribute.Key))) return;

        record.Attributes = attributes.Where(attribute => !PersonalDataAttributes.IsPersonal(attribute.Key)).ToList();
    }
}
