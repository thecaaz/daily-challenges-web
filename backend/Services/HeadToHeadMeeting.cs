using DailyChallenges.Models;

namespace DailyChallenges.Services;

/// <summary>How a meeting ended for the user whose point of view the record takes.</summary>
internal enum HeadToHeadOutcome { Win, Loss }

/// <summary>
/// One game and scoring day on which both users have a ranked submission. <see cref="CompletedAt"/> is when
/// the later of the two compared submissions was made; it orders meetings that share a scoring day.
/// </summary>
internal sealed record HeadToHeadMeeting(Game Game, DateTime ScoringDay, HeadToHeadOutcome Outcome, DateTime CompletedAt);
