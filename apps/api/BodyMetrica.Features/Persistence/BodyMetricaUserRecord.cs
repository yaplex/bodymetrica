using Azure;
using Azure.Data.Tables;

namespace BodyMetrica.Features.Persistence;

/// <summary>
/// User profile stored in Azure Table Storage.
/// PartitionKey = external (Auth0) id, RowKey = <see cref="ProfileRowKey"/>.
/// </summary>
public class BodyMetricaUserRecord : ITableEntity
{
    public const string ProfileRowKey = "profile";

    public string PartitionKey { get; set; } = string.Empty;
    public string RowKey { get; set; } = ProfileRowKey;
    public DateTimeOffset? Timestamp { get; set; }
    public ETag ETag { get; set; }

    public string ExternalId { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; }
    public string? WeightUnits { get; set; }
    public string? Name { get; set; }
    public string? Picture { get; set; }
    public string? Email { get; set; }
    public bool? EmailVerified { get; set; }
}
