using Azure;
using Azure.Data.Tables;

namespace BodyMetrica.Features.Persistence;

public interface IUserRepository
{
    Task<BodyMetricaUserRecord?> FindByExternalIdAsync(string externalId, CancellationToken cancellationToken = default);

    /// <summary>Adds the user; if it already exists (e.g. concurrent first login), returns the stored one.</summary>
    Task<BodyMetricaUserRecord> AddOrGetAsync(BodyMetricaUserRecord user, CancellationToken cancellationToken = default);

    Task UpdateAsync(BodyMetricaUserRecord user, CancellationToken cancellationToken = default);
}

public class TableUserRepository(TableClient table) : IUserRepository
{
    public async Task<BodyMetricaUserRecord?> FindByExternalIdAsync(string externalId,
        CancellationToken cancellationToken = default)
    {
        var response = await table.GetEntityIfExistsAsync<BodyMetricaUserRecord>(
            externalId, BodyMetricaUserRecord.ProfileRowKey, cancellationToken: cancellationToken);

        return response.HasValue ? response.Value : null;
    }

    public async Task<BodyMetricaUserRecord> AddOrGetAsync(BodyMetricaUserRecord user,
        CancellationToken cancellationToken = default)
    {
        user.PartitionKey = user.ExternalId;
        user.RowKey = BodyMetricaUserRecord.ProfileRowKey;

        try
        {
            await table.AddEntityAsync(user, cancellationToken);
            return user;
        }
        catch (RequestFailedException ex) when (ex.Status == 409)
        {
            return await FindByExternalIdAsync(user.ExternalId, cancellationToken) ?? user;
        }
    }

    public async Task UpdateAsync(BodyMetricaUserRecord user, CancellationToken cancellationToken = default)
    {
        user.PartitionKey = user.ExternalId;
        user.RowKey = BodyMetricaUserRecord.ProfileRowKey;
        await table.UpdateEntityAsync(user, ETag.All, TableUpdateMode.Merge, cancellationToken);
    }
}
