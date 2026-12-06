using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DailyChallenges.Services;
using DailyChallenges.DTOs;
using DailyChallenges.Mapping;

namespace DailyChallenges.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class SubmissionsController(
    ISubmissionQueryService submissionQueries,
    ISubmissionCreationService submissionCreation,
    ISubmissionScoreEditService submissionScoreEdits,
    ISubmissionDeletionService submissionDeletion) : ControllerBase
{
    private const int DefaultPageSize = 50;
    private const string InvalidScoringDayMessage = "Invalid scoringDay format (expected yyyy-MM-dd)";

    [HttpGet("game/{gameId}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetByGame(int gameId, [FromQuery] string? scoringDay = null, [FromQuery] int page = Paging.FirstPage, [FromQuery] int pageSize = DefaultPageSize, CancellationToken ct = default)
    {
        if (!ScoringDayCalculator.TryParseScoringDay(scoringDay, out DateTime? parsedDay))
            return InvalidScoringDay();

        var (clampedPage, clampedPageSize) = Paging.Clamp(page, pageSize);
        return Ok(await submissionQueries.GetByGameAsync(new GameSubmissionsPageRequest(gameId, parsedDay, clampedPage, clampedPageSize), User, ct));
    }

    [HttpGet("game/{gameId}/available-dates")]
    [AllowAnonymous]
    public async Task<IActionResult> GetAvailableDates(int gameId, CancellationToken ct) =>
        Ok(await submissionQueries.GetAvailableDatesAsync(gameId, ct));

    [HttpGet("game/{gameId}/has-submitted")]
    [AllowAnonymous]
    public async Task<IActionResult> HasSubmittedForLatest(int gameId, CancellationToken ct) =>
        Ok(new { hasSubmittedForLatest = await submissionQueries.HasUserSubmittedForLatestAsync(gameId, User, ct) });

    [HttpGet("game/{gameId}/today-submitters")]
    [AllowAnonymous]
    public async Task<IActionResult> GetTodaySubmitters(int gameId, CancellationToken ct) =>
        Ok(await submissionQueries.GetTodaySubmittersAsync(gameId, ct));

    [HttpGet("game/{gameId}/winner")]
    [AllowAnonymous]
    public async Task<IActionResult> GetWinner(int gameId, [FromQuery] string? scoringDay = null, CancellationToken ct = default)
    {
        if (!ScoringDayCalculator.TryParseScoringDay(scoringDay, out DateTime? parsedDay))
            return InvalidScoringDay();

        var winner = await submissionQueries.GetWinnerAsync(gameId, parsedDay, User, ct);
        return winner == null ? NoContent() : Ok(winner);
    }

    [HttpGet("game/{gameId}/unfiltered")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<IActionResult> GetUnfilteredByGame(int gameId, CancellationToken ct) =>
        Ok(await submissionQueries.GetUnfilteredByGameAsync(gameId, ct));

    [HttpPost]
    [Authorize]
    [RequestSizeLimit(RequestBodyLimits.UploadBytes)]
    public async Task<IActionResult> Create([FromForm] SubmissionCreateRequest request, CancellationToken ct)
    {
        var draft = new SubmissionDraftRequest(request.GameId, request.Score, request.Username, request.Screenshot) { Thumbnail = request.Thumbnail };
        var (submissionDto, xpGain) = await submissionCreation.CreateAsync(draft, User, ct);
        var response = new { submission = submissionDto, xpGain };
        return CreatedAtAction(nameof(GetByGame), new { gameId = request.GameId }, response);
    }

    [HttpGet("{id}/screenshot")]
    [AllowAnonymous]
    public async Task<IActionResult> GetScreenshot(int id, [FromQuery] long? exp = null, [FromQuery] string? sig = null, [FromQuery] string? size = null, CancellationToken ct = default)
    {
        var request = new ScreenshotRequest(id, exp, sig) { IsThumbnail = size == SubmissionScreenshotUrl.ThumbnailSize };
        var screenshot = await submissionQueries.GetScreenshotAsync(request, ct);
        if (screenshot == null) return NotFound();

        Response.Headers.CacheControl = ImageResponseHeaders.CacheControlFor(screenshot.Caching);
        return new FileStreamResult(screenshot.Content, ContentTypes.ForStoredImage(screenshot.ContentType))
        {
            LastModified = ImageResponseHeaders.LastModifiedOf(screenshot.CreatedAt)
        };
    }

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var dto = await submissionQueries.GetByIdAsync(id, User, ct);
        return dto == null ? NotFound() : Ok(dto);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<IActionResult> Update(int id, [FromBody] SubmissionUpdateModel model, CancellationToken ct) =>
        Ok(await submissionScoreEdits.UpdateAsync(id, model.Score, ct));

    [HttpDelete("{id}")]
    [Authorize(Roles = AuthRoles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await submissionDeletion.DeleteAsync(id, ct);
        return NoContent();
    }

    private BadRequestObjectResult InvalidScoringDay() => BadRequest(new { message = InvalidScoringDayMessage });
}
