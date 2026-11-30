using System.Security.Claims;
using DailyChallenges.DTOs;
using DailyChallenges.Exceptions;
using DailyChallenges.Models;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Services;

public sealed class HeadToHeadService(
    IUserProfileRepository users,
    IHeadToHeadRepository headToHead,
    IGameRepository games,
    IScoreVisibilityService visibility) : IHeadToHeadService
{
    /// <summary>
    /// Hidden-scores rule, as for highscores: past scoring days always count; a meeting on a game's current
    /// scoring day counts only when the viewer may see that day (an admin, or someone who submitted for it).
    /// </summary>
    public async Task<HeadToHeadDto> GetHeadToHeadAsync(HeadToHeadPair pair, ClaimsPrincipal? viewer, CancellationToken ct)
    {
        if (pair.UserId == pair.OpponentId) throw new ValidationException("A user cannot be compared with themselves.");

        var user = await GetExistingUserAsync(pair.UserId, ct);
        var opponent = await GetExistingUserAsync(pair.OpponentId, ct);
        var meetings = await FindMeetingsAsync(pair, ct);
        var visibleMeetings = await VisibleMeetingsAsync(meetings, ScoreViewer.From(viewer), ct);

        return HeadToHeadSummaryCalculator.Summarize(user, opponent, visibleMeetings);
    }

    private async Task<User> GetExistingUserAsync(int userId, CancellationToken ct) =>
        await users.GetByIdAsync(userId, ct) ?? throw new NotFoundException("User not found");

    private async Task<List<HeadToHeadMeeting>> FindMeetingsAsync(HeadToHeadPair pair, CancellationToken ct)
    {
        var rows = await headToHead.GetSharedScoringDaySubmissionsAsync(pair.UserId, pair.OpponentId, ct);
        if (rows.Count == 0) return [];

        var gamesById = (await games.GetAllAsync(ct)).ToDictionary(game => game.Id);
        return HeadToHeadMeetingFinder.FindMeetings(rows, gamesById, pair.UserId);
    }

    private async Task<List<HeadToHeadMeeting>> VisibleMeetingsAsync(List<HeadToHeadMeeting> meetings, ScoreViewer viewer, CancellationToken ct)
    {
        var visibleMeetings = new List<HeadToHeadMeeting>(meetings.Count);
        foreach (var meeting in meetings)
        {
            if (await visibility.CanSeeDayAsync(viewer, meeting.Game, meeting.ScoringDay, ct))
                visibleMeetings.Add(meeting);
        }
        return visibleMeetings;
    }
}
