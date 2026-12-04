using System.Net;
using DailyChallenges.Services;

namespace DailyChallenges.Tests;

public class ClientAddressPartitionTests
{
    [Theory]
    [InlineData("203.0.113.7", "203.0.113.7")]
    [InlineData("::ffff:203.0.113.7", "203.0.113.7")]
    [InlineData("2001:db8:1:2:3:4:5:6", "2001:db8:1:2::/64")]
    [InlineData("2001:db8:1:2:ffff:ffff:ffff:ffff", "2001:db8:1:2::/64")]
    public void Key_is_the_ipv4_address_or_the_ipv6_slash_64(string address, string expected) =>
        Assert.Equal(expected, ClientAddressPartition.KeyFor(IPAddress.Parse(address)));

    [Fact]
    public void Missing_address_has_a_fixed_key() =>
        Assert.Equal("unknown", ClientAddressPartition.KeyFor(null));
}
