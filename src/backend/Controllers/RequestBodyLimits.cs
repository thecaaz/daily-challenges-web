namespace DailyChallenges.Controllers;

/// <summary>
/// Request body size limits. JSON endpoints get <see cref="DefaultBytes"/> (registered as a global filter), so a
/// client can't make the server read megabytes before validation rejects them; the image upload actions opt into
/// <see cref="UploadBytes"/>, the same 5 MB as nginx's client_max_body_size (a 2 MB screenshot, a thumbnail and
/// the form fields fit easily), so nothing nginx lets through is refused here with a different response.
/// </summary>
internal static class RequestBodyLimits
{
    public const long DefaultBytes = 64 * 1024;
    public const long UploadBytes = 5 * 1024 * 1024;
}
