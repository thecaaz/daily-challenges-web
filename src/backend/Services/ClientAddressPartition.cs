using System.Net;
using System.Net.Sockets;

namespace DailyChallenges.Services;

/// <summary>
/// Rate-limit partition key for a client address. An IPv6 client normally controls a whole /64, so keying by
/// the full address would hand it 2^64 separate budgets; IPv6 addresses are keyed by their /64 prefix instead.
/// IPv4 (including IPv4-mapped IPv6) is keyed by the full address.
/// </summary>
public static class ClientAddressPartition
{
    private const int Ipv6PrefixBytes = 8;
    private const int Ipv6AddressBytes = 16;
    private const string UnknownClient = "unknown";

    public static string KeyFor(IPAddress? address)
    {
        if (address is null) return UnknownClient;
        if (address.IsIPv4MappedToIPv6) return address.MapToIPv4().ToString();
        if (address.AddressFamily != AddressFamily.InterNetworkV6) return address.ToString();

        var prefix = new byte[Ipv6AddressBytes];
        address.GetAddressBytes().AsSpan(0, Ipv6PrefixBytes).CopyTo(prefix);
        return $"{new IPAddress(prefix)}/64";
    }
}
