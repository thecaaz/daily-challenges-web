using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using DailyChallenges.DTOs;
using DailyChallenges.Services;
using DailyChallenges.Services.Contracts;

namespace DailyChallenges.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController(
    IRegistrationService registration,
    ILoginService login,
    ISessionService sessions,
    IPasswordChangeService passwords,
    ICurrentUserService currentUser) : ControllerBase
{
    private const string SessionExpiredMessage = "Session expired. Please log in again.";

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthRateLimitOptions.PolicyName)]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto, CancellationToken ct) =>
        Ok(await registration.RegisterAsync(dto.Username, dto.Password, ct));

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthRateLimitOptions.PolicyName)]
    public async Task<IActionResult> Login([FromBody] LoginDto dto, CancellationToken ct) =>
        Ok(await login.LoginAsync(dto.Username, dto.Password, Response, ct));

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await sessions.LogoutAsync(Request, Response, ct);
        return Ok(new { success = true });
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthRateLimitOptions.RefreshPolicyName)]
    public async Task<IActionResult> Refresh(CancellationToken ct)
    {
        var result = await sessions.RefreshAsync(Request, Response, ct);
        if (result == null) return Unauthorized(new { message = SessionExpiredMessage });
        return Ok(result);
    }

    /// <summary>Ends every other session; the response carries the new session (access token and refresh cookie).</summary>
    [HttpPost("password")]
    [Authorize]
    [EnableRateLimiting(AuthRateLimitOptions.PolicyName)]
    public async Task<IActionResult> ChangePassword([CurrentUserId(WhenMissing = MissingUserIdResponse.Unauthorized)] int userId, [FromBody] ChangePasswordDto dto, CancellationToken ct) =>
        Ok(await passwords.ChangePasswordAsync(new PasswordChange(userId, dto?.CurrentPassword, dto?.NewPassword), Response, ct));

    [HttpGet("me")]
    [AllowAnonymous]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var user = await currentUser.GetCurrentUserAsync(User, ct);
        if (user == null) return Unauthorized();
        return Ok(user);
    }
}
