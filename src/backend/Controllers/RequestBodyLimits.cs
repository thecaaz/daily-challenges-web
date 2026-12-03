namespace DailyChallenges.Controllers;

/// <summary>
/// Request body size limits. JSON endpoints get <see cref="DefaultBytes"/> (registered as a global filter), so a
/// client can't make the server read megabytes before validation rejects them; the image upload actions opt into
/// <see cref="UploadBytes"/> (a 2 MB screenshot, a thumbnail and the form fields, under nginx's 5 MB).
/// </summary>
internal static class RequestBodyLimits
{
    public const long DefaultBytes = 64 * 1024;
    public const long UploadBytes = 4 * 1024 * 1024;
}
