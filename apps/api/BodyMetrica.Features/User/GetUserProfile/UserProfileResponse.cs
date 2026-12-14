using BodyMetrica.Features.Persistence;

namespace BodyMetrica.Features.User.GetUserProfile;

public class UserProfileResponse
{
    public string? Name { get; set; }
    public string? WeightUnits { get; set; }

    public static UserProfileResponse From(BodyMetricaUserRecord user) => new()
    {
        Name = user.Name,
        WeightUnits = user.WeightUnits
    };
}
