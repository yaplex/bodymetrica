using Azure.Data.Tables;

namespace BodyMetrica.Features.Persistence;

public interface ILogRepository<T> where T : BodyMetricaRecord
{
    Task AddAsync(T record, CancellationToken cancellationToken = default);

    /// <summary>Returns the owner's most recent records, newest first (by RecordDate).</summary>
    Task<IReadOnlyList<T>> GetRecentAsync(string ownerId, int count, CancellationToken cancellationToken = default);
}

/// <summary>Persists per-user log records; the RowKey must sort newest-first.</summary>
public class TableLogRepository<T>(TableClient table, Func<T, DateTimeOffset> recordDate) : ILogRepository<T>
    where T : BodyMetricaRecord, new()
{
    public async Task AddAsync(T record, CancellationToken cancellationToken = default)
    {
        record.PartitionKey = record.OwnerId;
        record.RowKey = TableKeys.NewestFirstRowKey(recordDate(record));
        await table.AddEntityAsync(record, cancellationToken);
    }

    public async Task<IReadOnlyList<T>> GetRecentAsync(string ownerId, int count,
        CancellationToken cancellationToken = default)
    {
        var result = new List<T>(count);
        if (count <= 0)
            return result;

        var query = table.QueryAsync<T>(
            x => x.PartitionKey == ownerId,
            maxPerPage: Math.Min(count, 1000),
            cancellationToken: cancellationToken);

        await foreach (var record in query)
        {
            result.Add(record);
            if (result.Count >= count)
                break;
        }

        return result;
    }
}
