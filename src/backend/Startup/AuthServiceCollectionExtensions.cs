using System.Text;
using System.Threading.RateLimiting;
using DailyChallenges.Repositories;
using DailyChallenges.Repositories.Contracts;
using DailyChallenges.Services;
using DailyChallenges.Services.Contracts;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace DailyChallenges.Startup;

/// <summary>Registration, login and refresh sessions, JWT bearer authentication and the login rate limit.</summary>
public static class AuthServiceCollectionExtensions
{
    private const string RateLimitedMessage = "Too many attempts. Please wait a minute and try again.";
    private const string RateLimitDisabledPartition = "disabled";
    private const string NotAnAccessTokenMessage = "Not an access token";
    private const string StaleSessionMessage = "Session ended";
    private const int MinPermitLimit = 1;
    private const int MinWindowSeconds = 1;

    public static IServiceCollection AddSessionServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<AdminBootstrapOptions>().Bind(configuration.GetSection(AdminBootstrapOptions.SectionName));
        services.AddScoped<IRegistrationService, RegistrationService>();
        services.AddScoped<ILoginService, LoginService>();
        services.AddScoped<ISessionService, SessionService>();
        services.AddScoped<IPasswordChangeService, PasswordChangeService>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<SessionIssuer>();
        services.AddScoped<RefreshTokenRevocations>();
        services.AddScoped<AccessTokenValidator>();
        services.AddScoped<ISessionRepository, EfSessionRepository>();
        services.AddSingleton<JwtTokenFactory>();
        services.AddSingleton<RefreshTokenReader>();
        services.AddSingleton<RefreshTokenCookie>();
        services.AddSingleton<KnownDeviceCookie>();
        services.AddSingleton<LoginAttemptLimiter>();
        services.AddSingleton<SessionRefreshLimiter>();
        services.AddSingleton<PasswordHasher>();
        return services;
    }

    /// <summary>
    /// Endpoints without [Authorize] or [AllowAnonymous] require an authenticated user (fallback policy), so a
    /// new endpoint is never public by accident. Binds <see cref="JwtOptions"/> (the key guard, including the Production fail-fast, lives in
    /// <see cref="JwtOptionsValidator"/>) and configures the bearer handler from <c>IOptions&lt;JwtOptions&gt;</c>
    /// rather than reading it eagerly, so test hosts can override the Jwt settings.
    /// </summary>
    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateOnStart();
        services.AddSingleton<IValidateOptions<JwtOptions>, JwtOptionsValidator>();

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
            .AddJwtBearer();

        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((options, jwt) =>
            {
                options.TokenValidationParameters = BuildTokenValidationParameters(jwt.Value);
                options.IncludeErrorDetails = false;
                options.Events = new JwtBearerEvents { OnTokenValidated = RejectUnusableTokensAsync };
            });

        services.AddAuthorization(options => options.FallbackPolicy = options.DefaultPolicy);
        return services;
    }

    /// <summary>
    /// Login/register brute-force protection: a fixed window per client (see <see cref="ClientAddressPartition"/>),
    /// answered with 429 and a JSON message. The per-username login attempt limits are <see cref="LoginAttemptLimiter"/>.
    /// </summary>
    public static IServiceCollection AddAuthRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<AuthRateLimitOptions>().Bind(configuration.GetSection(AuthRateLimitOptions.SectionName));
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = WriteRateLimitedResponseAsync;
            options.AddPolicy(AuthRateLimitOptions.PolicyName, context => GetClientPartition(context, settings => settings.PermitLimit));
            options.AddPolicy(AuthRateLimitOptions.RefreshPolicyName, context => GetClientPartition(context, settings => settings.RefreshPermitLimit));
        });
        return services;
    }

    private static TokenValidationParameters BuildTokenValidationParameters(JwtOptions jwt) => new()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwt.Issuer,
        ValidAudience = jwt.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key ?? string.Empty)),
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256]
    };

    /// <summary>
    /// Only access tokens authenticate API calls. Refresh tokens (and tokens issued before token_use existed)
    /// are rejected, and so are access tokens of an ended session (see <see cref="AccessTokenValidator"/>);
    /// the client then refreshes or logs in again.
    /// </summary>
    private static async Task RejectUnusableTokensAsync(TokenValidatedContext context)
    {
        if (context.Principal?.FindFirst(TokenClaims.TokenUse)?.Value != TokenClaims.Access)
        {
            context.Fail(NotAnAccessTokenMessage);
            return;
        }

        var validator = context.HttpContext.RequestServices.GetRequiredService<AccessTokenValidator>();
        if (!await validator.IsCurrentAsync(context.Principal, context.HttpContext.RequestAborted))
            context.Fail(StaleSessionMessage);
    }

    private static async ValueTask WriteRateLimitedResponseAsync(OnRejectedContext context, CancellationToken ct)
    {
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
            context.HttpContext.Response.Headers.RetryAfter = ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString();
        await context.HttpContext.Response.WriteAsJsonAsync(new { message = RateLimitedMessage }, ct);
    }

    /// <summary>
    /// A fixed window per client and policy (each policy keeps its own partitions). Enabled unless configured
    /// otherwise, except in the Testing environment.
    /// </summary>
    private static RateLimitPartition<string> GetClientPartition(HttpContext httpContext, Func<AuthRateLimitOptions, int> permitLimit)
    {
        var cfg = httpContext.RequestServices.GetRequiredService<IOptions<AuthRateLimitOptions>>().Value;
        if (!cfg.IsEnabledIn(httpContext.RequestServices.GetRequiredService<IHostEnvironment>()))
            return RateLimitPartition.GetNoLimiter(RateLimitDisabledPartition);

        var client = ClientAddressPartition.KeyFor(httpContext.Connection.RemoteIpAddress);
        return RateLimitPartition.GetFixedWindowLimiter(client, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = Math.Max(MinPermitLimit, permitLimit(cfg)),
            Window = TimeSpan.FromSeconds(Math.Max(MinWindowSeconds, cfg.WindowSeconds)),
            QueueLimit = 0,
            AutoReplenishment = true
        });
    }
}
