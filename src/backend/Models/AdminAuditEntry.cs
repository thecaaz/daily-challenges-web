using System.ComponentModel.DataAnnotations;

namespace DailyChallenges.Models;

/// <summary>
/// What an admin did to a user's account, kept for accountability and never deleted. It is not telemetry:
/// it stays in the database and never reaches logs or Grafana. Neither id is a foreign key, so an entry
/// outlives the user it describes. XP adjustments are audited by their XP event instead.
/// </summary>
public sealed class AdminAuditEntry
{
    public int Id { get; set; }

    /// <summary>UTC time of the action.</summary>
    public DateTime CreatedAt { get; set; }

    public int AdminUserId { get; set; }

    /// <summary>One of <see cref="AdminAuditActions"/>.</summary>
    [MaxLength(32)]
    public string Action { get; set; } = string.Empty;

    public int TargetUserId { get; set; }

    /// <summary>Freeform context, e.g. which league went to which member.</summary>
    [MaxLength(200)]
    public string? Details { get; set; }
}

public static class AdminAuditActions
{
    public const string PasswordReset = "password_reset";
    public const string UserDeleted = "user_deleted";
    public const string LeagueHandedOver = "league_handed_over";
    public const string LeagueDeleted = "league_deleted";
}
