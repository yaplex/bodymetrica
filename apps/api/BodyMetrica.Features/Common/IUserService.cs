using BodyMetrica.Features.Persistence;
using Microsoft.Extensions.Caching.Memory;

namespace BodyMetrica.Features.Common;

public interface IUserService
{
    Task<BodyMetricaUserRecord> GetLoggedInUser();
    Task UpdateUser(BodyMetricaUserRecord user);
}

public class UserService(IAuth0 auth0, IMemoryCache cache, IUserRepository users) : IUserService
{
    public async Task<BodyMetricaUserRecord> GetLoggedInUser()
    {
        var externalUserId = auth0.GetLoggedInUserId();
        var user = await FindByExternalId(externalUserId);

        if (user == null)
        {
            // this is first time user logs in or created account, need to create a record in storage.
            var auth0Info = await auth0.GetUser();
            var newUser = CreateDefaultBodyMetricaUser(auth0Info);

            user = await users.AddOrGetAsync(newUser);
            AddToCache(user);
        }

        return user;
    }

    public async Task UpdateUser(BodyMetricaUserRecord user)
    {
        await users.UpdateAsync(user);
        AddToCache(user);
    }

    private async Task<BodyMetricaUserRecord?> FindByExternalId(string externalUserId)
    {
        var cachedRecord = cache.Get<BodyMetricaUserRecord>(externalUserId);
        if (null != cachedRecord)
            return cachedRecord;

        var user = await users.FindByExternalIdAsync(externalUserId);
        if (null != user)
            AddToCache(user);

        return user;
    }

    private void AddToCache(BodyMetricaUserRecord user)
    {
        cache.Set(user.ExternalId, user, new MemoryCacheEntryOptions
        {
            SlidingExpiration = TimeSpan.FromMinutes(1), // minimum cache time
            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5) // maximum cache time
        });
    }

    private static BodyMetricaUserRecord CreateDefaultBodyMetricaUser(Auth0UserInformation auth0Info)
    {
        var newUser = new BodyMetricaUserRecord
        {
            ExternalId = auth0Info.sub,
            Name = auth0Info.name,
            Picture = auth0Info.picture,
            Email = auth0Info.email,
            EmailVerified = auth0Info.email_verified,
            CreatedAt = DateTimeOffset.Now,

            WeightUnits = "kg"
        };
        return newUser;
    }
}
