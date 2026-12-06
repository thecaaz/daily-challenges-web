using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class InfoController(IInfoService info) : ControllerBase
{
    /// <summary>
    /// <paramref name="include"/>: comma-separated parts, "release" and/or "changelog"; omitted means both.
    /// The version badge asks only for the release, so it never waits for the changelog.
    /// </summary>
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get([FromQuery] string? include) => Ok(await info.GetInfoAsync(InfoInclude.Parse(include)));
}
