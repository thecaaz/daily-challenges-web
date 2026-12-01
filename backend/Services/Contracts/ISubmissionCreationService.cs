using DailyChallenges.DTOs;
using System.Security.Claims;

namespace DailyChallenges.Services;

public interface ISubmissionCreationService
{
    /// <summary>
    /// Stores a submission for the game's current scoring day and awards its XP in the same transaction.
    /// Throws ValidationException for an unknown game, a blank score or a missing or empty screenshot, and
    /// ConflictException when the user has already submitted for the day.
    /// </summary>
    /// <returns>Tuple of the created SubmissionDto and the XP awarded (0 for anonymous users).</returns>
    Task<(SubmissionDto Dto, int XpGain)> CreateAsync(SubmissionDraftRequest request, ClaimsPrincipal user, CancellationToken ct);
}

/// <summary>A new submission as entered; <see cref="Username"/> is only used for anonymous submitters.</summary>
public sealed record SubmissionDraftRequest(int GameId, string Score, string? Username, IFormFile? Screenshot)
{
    /// <summary>Optional; see <see cref="SubmissionDraftBuilder"/> for when it is kept.</summary>
    public IFormFile? Thumbnail { get; init; }
}
