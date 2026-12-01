using DailyChallenges.Data;

namespace DailyChallenges.Tests;

public class DatabaseCompactionTests
{
    private const long PageSize = 4096;

    private static DatabaseSpace Space(long pages, long freePages) => new(pages, freePages, PageSize);

    [Fact]
    public void Compacts_when_a_quarter_of_the_file_is_free_and_the_disk_has_room()
    {
        var space = Space(pages: 1000, freePages: 250);

        Assert.True(DatabaseCompaction.ShouldCompact(space, availableDiskBytes: 750 * PageSize * 2));
    }

    [Fact]
    public void Leaves_a_mostly_used_file_alone()
    {
        var space = Space(pages: 1000, freePages: 249);

        Assert.False(DatabaseCompaction.ShouldCompact(space, availableDiskBytes: long.MaxValue));
    }

    [Fact]
    public void Skips_when_the_disk_has_no_room_for_the_copy()
    {
        var space = Space(pages: 1000, freePages: 500);

        Assert.False(DatabaseCompaction.ShouldCompact(space, availableDiskBytes: 500 * PageSize * 2 - 1));
    }

    [Fact]
    public void Skips_when_the_disk_cannot_be_inspected()
    {
        var space = Space(pages: 1000, freePages: 900);

        Assert.False(DatabaseCompaction.ShouldCompact(space, availableDiskBytes: null));
    }

    [Fact]
    public void An_empty_file_has_nothing_free()
    {
        Assert.Equal(0, Space(pages: 0, freePages: 0).FreeShare);
    }
}
