using System.Globalization;
using Azure;
using Azure.Data.Tables;

namespace BodyMetrica.Features.Persistence;

public interface IPhotoUsageRepository
{
    /// <summary>Counts one photo for the user, or returns false when the day's limit is already used up.</summary>
    Task<bool> TryUseAsync(string userId, DateOnly day, int dailyLimit, CancellationToken cancellationToken = default);
}

/// <summary>
/// How many photos a user sent on their latest day with photos. Stored in the Users table, next to the profile:
/// PartitionKey = external (Auth0) id, RowKey = <see cref="UsageRowKey"/>.
/// </summary>
public class PhotoUsageRecord : ITableEntity
{
    public const string UsageRowKey = "photo-usage";

    public string PartitionKey { get; set; } = string.Empty;
    public string RowKey { get; set; } = UsageRowKey;
    public DateTimeOffset? Timestamp { get; set; }
    public ETag ETag { get; set; }

    /// <summary>yyyy-MM-dd (UTC)</summary>
    public string Day { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class TablePhotoUsageRepository(TableClient table) : IPhotoUsageRepository
{
    private const int MaxAttempts = 5;

    public async Task<bool> TryUseAsync(string userId, DateOnly day, int dailyLimit,
        CancellationToken cancellationToken = default)
    {
        var today = day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        for (var attempt = 1; ; attempt++)
        {
            var response = await table.GetEntityIfExistsAsync<PhotoUsageRecord>(
                userId, PhotoUsageRecord.UsageRowKey, cancellationToken: cancellationToken);
            var stored = response.HasValue ? response.Value : null;
            var usedToday = stored?.Day == today ? stored.Count : 0;
            if (usedToday >= dailyLimit)
                return false;

            var updated = new PhotoUsageRecord { PartitionKey = userId, Day = today, Count = usedToday + 1 };
            try
            {
                if (stored == null)
                    await table.AddEntityAsync(updated, cancellationToken);
                else
                    await table.UpdateEntityAsync(updated, stored.ETag, TableUpdateMode.Replace, cancellationToken);
                return true;
            }
            catch (RequestFailedException ex) when (ex.Status is 409 or 412 && attempt < MaxAttempts)
            {
                // Another request of the same user changed the count first: read it again.
            }
        }
    }
}
