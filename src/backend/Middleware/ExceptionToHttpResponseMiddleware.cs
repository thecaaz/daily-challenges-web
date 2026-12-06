using System.Text.Json;
using DailyChallenges.Exceptions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace DailyChallenges.Middleware;

/// <summary>
/// Turns exceptions into <c>{ "message": ... }</c> JSON responses.
/// Domain exceptions carry their own message; anything unexpected becomes a generic 500.
/// Once the response has started the status code can no longer change, so the exception is
/// logged and rethrown and the server aborts the response.
/// A cancellation caused by the client aborting the request is not an error: nobody is left to
/// read a response, so it is logged at Debug and no body is written.
/// </summary>
public sealed class ExceptionToHttpResponseMiddleware(RequestDelegate next, ILogger<ExceptionToHttpResponseMiddleware> logger)
{
    public const string GenericErrorMessage = "An unexpected error occurred.";

    /// <summary>Message withheld: unconverted throw sites are rare and framework IOEs can leak internals.</summary>
    private const string InvalidOperationMessage = "The request could not be completed.";

    /// <summary>Messages withheld: framework messages can carry key values and parameter names.</summary>
    private const string KeyNotFoundMessage = "The requested item was not found.";
    private const string InvalidArgumentMessage = "The request contains an invalid value.";
    private const string RequestTooLargeMessage = "The request is too large.";
    private const string MalformedRequestMessage = "The request could not be read.";

    private const string JsonContentType = "application/json";

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException ex) when (context.RequestAborted.IsCancellationRequested)
        {
            logger.LogDebug(ex, "Request aborted by the client");
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted)
            {
                logger.LogError(ex, "Unhandled exception after the response started");
                throw;
            }

            var (status, message) = Map(ex);
            Log(ex, status);
            await WriteErrorAsync(context.Response, status, message);
        }
    }

    /// <summary>
    /// Our own code throws only domain exceptions. The KeyNotFoundException and ArgumentException arms stay for
    /// BCL and framework throws (dictionary lookups, Enum.Parse, ArgumentNullException.ThrowIfNull, LevelCalculator
    /// range checks); removing them would turn those 404/400 responses into 500s. Their messages are not ours, so
    /// clients get fixed ones and the original goes to the log.
    /// </summary>
    private static (int Status, string Message) Map(Exception ex) => ex switch
    {
        NotFoundException => (StatusCodes.Status404NotFound, ex.Message),
        ForbiddenException => (StatusCodes.Status403Forbidden, ex.Message),
        ConflictException => (StatusCodes.Status409Conflict, ex.Message),
        ValidationException => (StatusCodes.Status400BadRequest, ex.Message),
        AuthenticationFailedException => (StatusCodes.Status401Unauthorized, ex.Message),
        TooManyRequestsException => (StatusCodes.Status429TooManyRequests, ex.Message),
        ServiceBusyException => (StatusCodes.Status503ServiceUnavailable, ex.Message),
        BadHttpRequestException badRequest => (badRequest.StatusCode, BadHttpRequestMessage(badRequest.StatusCode)),
        KeyNotFoundException => (StatusCodes.Status404NotFound, KeyNotFoundMessage),
        ArgumentException => (StatusCodes.Status400BadRequest, InvalidArgumentMessage),
        InvalidOperationException => (StatusCodes.Status400BadRequest, InvalidOperationMessage),
        _ => (StatusCodes.Status500InternalServerError, GenericErrorMessage)
    };

    /// <summary>Kestrel's own rejections of a request it could not read, e.g. a body over the size limit (413).</summary>
    private static string BadHttpRequestMessage(int status) =>
        status == StatusCodes.Status413PayloadTooLarge ? RequestTooLargeMessage : MalformedRequestMessage;

    /// <summary>
    /// InvalidOperationException is a temporary fallback to 400: every expected failure should throw a
    /// domain exception instead, so it is logged as a warning to find the remaining throw sites.
    /// </summary>
    private void Log(Exception ex, int status)
    {
        if (status >= StatusCodes.Status500InternalServerError)
            logger.LogError(ex, "Unhandled exception while processing request");
        else if (ex is InvalidOperationException)
            logger.LogWarning(ex, "InvalidOperationException mapped to 400; convert this throw site to a domain exception");
        else
            logger.LogDebug("Request failed with {Status}: {Message}", status, ex.Message);
    }

    private static async Task WriteErrorAsync(HttpResponse response, int status, string message)
    {
        response.Clear();
        response.ContentType = JsonContentType;
        response.StatusCode = status;
        await response.WriteAsync(JsonSerializer.Serialize(new { message }));
    }
}

public static class ExceptionToHttpResponseMiddlewareExtensions
{
    public static IApplicationBuilder UseExceptionToHttpResponse(this IApplicationBuilder builder) =>
        builder.UseMiddleware<ExceptionToHttpResponseMiddleware>();
}
