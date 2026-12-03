using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Net.Http.Headers;

namespace DailyChallenges.Middleware;

/// <summary>
/// Responses that don't set their own Cache-Control get "no-store": API responses carry personal data, invite
/// tokens and signed screenshot URLs, none of which a browser or proxy should keep. The image endpoints set
/// their own caching and are left alone.
/// </summary>
public sealed class NoStoreByDefaultMiddleware(RequestDelegate next)
{
    private const string NoStore = "no-store";

    public Task InvokeAsync(HttpContext context)
    {
        context.Response.OnStarting(() =>
        {
            if (!context.Response.Headers.ContainsKey(HeaderNames.CacheControl))
                context.Response.Headers.CacheControl = NoStore;
            return Task.CompletedTask;
        });
        return next(context);
    }
}

public static class NoStoreByDefaultMiddlewareExtensions
{
    public static IApplicationBuilder UseNoStoreByDefault(this IApplicationBuilder builder) =>
        builder.UseMiddleware<NoStoreByDefaultMiddleware>();
}
