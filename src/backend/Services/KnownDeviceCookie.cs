using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;

namespace DailyChallenges.Services;

/// <summary>
/// Marks a browser in which a user has logged in successfully: "{userId}.{nonce}.{hmac}", HMAC-SHA256 with a key
/// derived (HKDF) from Jwt:Key. A client presenting it for the account it logs into is exempt from the per-username
/// login ceiling (not from its per-client limit), so strangers guessing from many addresses can't lock the user out
/// of browsers they already use. HttpOnly, SameSite=Strict, sent only to the auth endpoints, kept for a year.
/// </summary>
public sealed class KnownDeviceCookie(IWebHostEnvironment environment, IOptions<JwtOptions> options)
{
    public const string Name = "known_device";

    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(365);
    private const int NonceBytes = 16;
    private const int KeyLengthBytes = 32;
    private const char Separator = '.';
    private const int PartCount = 3;
    private static readonly byte[] KeyInfo = Encoding.UTF8.GetBytes("daily-challenges:known-device:v1");

    private readonly byte[] _key = HKDF.DeriveKey(
        HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(options.Value.Key ?? string.Empty), KeyLengthBytes, salt: null, info: KeyInfo);
    private readonly string _path = RefreshTokenCookie.PathFor(options.Value);

    public bool IsKnownFor(HttpRequest request, int userId)
    {
        if (!request.Cookies.TryGetValue(Name, out var value)) return false;
        var parts = value.Split(Separator);
        if (parts.Length != PartCount || parts[0] != UserIdText(userId)) return false;
        return TryParseHex(parts[2], out var signature)
            && CryptographicOperations.FixedTimeEquals(signature, Sign(parts[0], parts[1]));
    }

    public void Write(HttpResponse response, int userId)
    {
        var id = UserIdText(userId);
        var nonce = Convert.ToHexString(RandomNumberGenerator.GetBytes(NonceBytes));
        var value = string.Join(Separator, id, nonce, Convert.ToHexString(Sign(id, nonce)));
        response.Cookies.Append(Name, value, new CookieOptions
        {
            HttpOnly = true,
            Secure = !environment.IsDevelopment(),
            SameSite = SameSiteMode.Strict,
            Path = _path,
            MaxAge = Lifetime
        });
    }

    private byte[] Sign(string userId, string nonce) =>
        HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes($"{userId}{Separator}{nonce}"));

    private static string UserIdText(int userId) => userId.ToString(CultureInfo.InvariantCulture);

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
