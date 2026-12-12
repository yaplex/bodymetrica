using System.Runtime.Serialization;
using Azure;
using Azure.Data.Tables;

namespace BodyMetrica.Features.Persistence;

/// <summary>
/// Base for per-user log records stored in Azure Table Storage.
/// PartitionKey = owner (user external id), RowKey = reverse-chronological key, so a
/// partition query returns the newest records first.
/// </summary>
public abstract class BodyMetricaRecord : IRecord, ITableEntity
{
    public string PartitionKey { get; set; } = string.Empty;
    public string RowKey { get; set; } = string.Empty;
    public DateTimeOffset? Timestamp { get; set; }
    public ETag ETag { get; set; }

    [IgnoreDataMember]
    public string Id => RowKey;

    /// <summary>External (Auth0) id of the user who owns the record; stored as the PartitionKey.</summary>
    [IgnoreDataMember]
    public string OwnerId
    {
        get => PartitionKey;
        set => PartitionKey = value;
    }

    public bool IsValid()
    {
        return !string.IsNullOrWhiteSpace(OwnerId);
    }
}
