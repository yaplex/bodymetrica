using Azure;
using Azure.Data.Tables;
using BodyMetrica.Features.Persistence;
using Moq;

namespace BodyMetrica.UnitTests.Features;

public class PhotoUsageRepositoryTests
{
    private static readonly DateOnly Today = new(2026, 12, 25);

    private readonly Mock<TableClient> _table = new();

    [Fact]
    public async Task FirstPhoto_IsCounted()
    {
        Stored(null);

        Assert.True(await TryUse(limit: 2));

        _table.Verify(x => x.AddEntityAsync(
            It.Is<PhotoUsageRecord>(r => r.PartitionKey == "user" && r.Day == "2026-12-25" && r.Count == 1),
            It.IsAny<CancellationToken>()));
    }

    [Theory]
    [InlineData("2026-12-25", 1, true, 2)]
    [InlineData("2026-12-25", 2, false, null)]
    [InlineData("2026-12-24", 2, true, 1)]
    public async Task Limit_AppliesPerDay(string day, int count, bool allowed, int? newCount)
    {
        Stored(new PhotoUsageRecord { Day = day, Count = count, ETag = new ETag("v1") });

        Assert.Equal(allowed, await TryUse(limit: 2));

        _table.Verify(x => x.UpdateEntityAsync(
            It.Is<PhotoUsageRecord>(r => r.Day == "2026-12-25" && r.Count == newCount), new ETag("v1"),
            TableUpdateMode.Replace, It.IsAny<CancellationToken>()), Times.Exactly(allowed ? 1 : 0));
    }

    [Fact]
    public async Task ConcurrentPhoto_IsCountedBeforeCheckingTheLimitAgain()
    {
        _table.SetupSequence(x => x.GetEntityIfExistsAsync<PhotoUsageRecord>("user", PhotoUsageRecord.UsageRowKey,
                null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(Response(new PhotoUsageRecord { Day = "2026-12-25", Count = 1 }))
            .ReturnsAsync(Response(new PhotoUsageRecord { Day = "2026-12-25", Count = 2 }));
        _table.Setup(x => x.UpdateEntityAsync(It.IsAny<PhotoUsageRecord>(), It.IsAny<ETag>(),
                TableUpdateMode.Replace, It.IsAny<CancellationToken>()))
            .ThrowsAsync(new RequestFailedException(412, "changed"));

        Assert.False(await TryUse(limit: 2));
    }

    private void Stored(PhotoUsageRecord? record) =>
        _table.Setup(x => x.GetEntityIfExistsAsync<PhotoUsageRecord>("user", PhotoUsageRecord.UsageRowKey,
            null, It.IsAny<CancellationToken>())).ReturnsAsync(Response(record));

    private static NullableResponse<PhotoUsageRecord> Response(PhotoUsageRecord? record)
    {
        var response = new Mock<NullableResponse<PhotoUsageRecord>>();
        response.Setup(x => x.HasValue).Returns(record != null);
        response.Setup(x => x.Value).Returns(record!);
        return response.Object;
    }

    private Task<bool> TryUse(int limit) =>
        new TablePhotoUsageRepository(_table.Object).TryUseAsync("user", Today, limit, TestContext.Current.CancellationToken);
}
