using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using DailyChallenges.Models;
using Microsoft.Extensions.Options;

namespace DailyChallenges.Services;

/// <summary>
/// Marks a browser in which a user has logged in successfully: "{userId}.{tokenVersion}.{deviceId}.{hmac}",
/// HMAC-SHA256 with a key derived (HKDF) from Jwt:Key. A client presenting a valid one for the account it logs into
/// gets a budget of its own instead of the shared per-username login ceiling (see <see cref="LoginAttemptLimiter"/>),
/// so strangers guessing from many addresses can't lock the user out of browsers they already use. It is bound to
/// the user's TokenVersion, so a password change or a detected token theft revokes every such cookie, and logging
/// out deletes it. HttpOnly, SameSite=Strict, sent only to the auth endpoints, kept for a year.
/// </summary>
public sealed class KnownDeviceCookie(IWebHostEnvironment environment, IOptions<JwtOptions> options)
{
    public const string Name = "known_device";

    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(365);
    private const int NonceBytes = 16;
    private const int KeyLengthBytes = 32;
    private const char Separator = '.';
    private const int PartCount = 4;
    private static readonly byte[] KeyInfo = Encoding.UTF8.GetBytes("daily-challenges:known-device:v1");

    private readonly byte[] _key = HKDF.DeriveKey(
        HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(options.Value.Key ?? string.Empty), KeyLengthBytes, salt: null, info: KeyInfo);
    private readonly string _path = RefreshTokenCookie.PathFor(options.Value);

    /// <summary>The device id of a valid known-device cookie for <paramref name="user"/>'s current sessions; null otherwise.</summary>
    public string? DeviceIdFor(HttpRequest request, User user)
    {
        if (!request.Cookies.TryGetValue(Name, out var value)) return null;
        var parts = value.Split(Separator);
        if (parts.Length != PartCount || parts[0] != Text(user.Id) || parts[1] != Text(user.TokenVersion)) return null;
        var isGenuine = TryParseHex(parts[3], out var signature)
            && CryptographicOperations.FixedTimeEquals(signature, Sign(parts[0], parts[1], parts[2]));
        return isGenuine ? parts[2] : null;
    }

    public void Write(HttpResponse response, User user)
    {
        var (id, version) = (Text(user.Id), Text(user.TokenVersion));
        var deviceId = Convert.ToHexString(RandomNumberGenerator.GetBytes(NonceBytes));
        var value = string.Join(Separator, id, version, deviceId, Convert.ToHexString(Sign(id, version, deviceId)));
        response.Cookies.Append(Name, value, BuildOptions(Lifetime));
    }

    /// <summary>Without Max-Age: browsers prefer it to the past Expires that deleting sets.</summary>
    public void Delete(HttpResponse response) => response.Cookies.Delete(Name, BuildOptions(maxAge: null));

    private CookieOptions BuildOptions(TimeSpan? maxAge) => new()
    {
        HttpOnly = true,
        Secure = !environment.IsDevelopment(),
        SameSite = SameSiteMode.Strict,
        Path = _path,
        MaxAge = maxAge
    };

    private byte[] Sign(string userId, string tokenVersion, string deviceId) =>
        HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(string.Join(Separator, userId, tokenVersion, deviceId)));

    private static string Text(int number) => number.ToString(CultureInfo.InvariantCulture);

    private static bool TryParseHex(string hex, out byte[] bytes)
    {
        try
        {
            bytes = Convert.FromHexString(hex);
            return true;
        }
        catch (FormatException)
        {
            bytes = [];
            return false;
        }
    }
}
