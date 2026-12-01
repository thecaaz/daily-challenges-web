using System.Security.Claims;
using DailyChallenges.DTOs;

namespace DailyChallenges.Services.Contracts;

/// <summary>The two registered users whose record is compared, from <see cref="UserId"/>'s point of view.</summary>
public sealed record HeadToHeadPair(int UserId, int OpponentId);

public interface IHeadToHeadService
{
    /// <summary>
    /// The lifetime record of the pair over their meetings: each game and scoring day on which both have a
    /// ranked submission. Meetings on a game's current scoring day count only when <paramref name="viewer"/>
    /// may see that day (the hidden-scores rule of <see cref="IScoreVisibilityService"/>).
    /// </summary>
    /// <exception cref="Exceptions.ValidationException">Both ids are the same user.</exception>
    /// <exception cref="Exceptions.NotFoundException">Either user does not exist.</exception>
    Task<HeadToHeadDto> GetHeadToHeadAsync(HeadToHeadPair pair, ClaimsPrincipal? viewer, CancellationToken ct);
}
