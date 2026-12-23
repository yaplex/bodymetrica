using BodyMetrica.Features.BloodPressure;
using BodyMetrica.Features.BloodPressure.GetRecentBloodPressureLogs;
using BodyMetrica.Features.Persistence;
using BodyMetrica.Features.User.GetUserProfile;
using BodyMetrica.Features.Weight.GetRecentWeightLogs;

namespace BodyMetrica.UnitTests.Features;

public class DtoMappingTests
{
    private static readonly DateTimeOffset RecordDate = new(2026, 12, 13, 8, 30, 0, TimeSpan.Zero);

    [Fact]
    public void RecentWeightLogDto_Copies_All_Fields()
    {
        var record = new WeightLogRecord { RowKey = "row-1", Weight = 70.25m, RecordDate = RecordDate };

        var dto = RecentWeightLogDto.From(record);

        Assert.Equal("row-1", dto.Id);
        Assert.Equal(70.25m, dto.Weight);
        Assert.Equal(RecordDate, dto.RecordDate);
    }

    [Fact]
    public void RecentBloodPressureLogDto_Copies_All_Fields()
    {
        var record = new BloodPressureLogRecord
        {
            RowKey = "row-2", Systolic = 120, Diastolic = 80, Pulse = 65, Note = "morning", RecordDate = RecordDate
        };

        var dto = RecentBloodPressureLogDto.From(record);

        Assert.Equal("row-2", dto.Id);
        Assert.Equal(120, dto.Systolic);
        Assert.Equal(80, dto.Diastolic);
        Assert.Equal(65, dto.Pulse);
        Assert.Equal(BloodPressureCategory.HighStage1, dto.Category);
        Assert.Equal("morning", dto.Note);
        Assert.Equal(RecordDate, dto.RecordDate);
    }

    [Fact]
    public void UserProfileResponse_Copies_Name_And_WeightUnits()
    {
        var user = new BodyMetricaUserRecord { Name = "Alex", WeightUnits = "lb", Email = "not-exposed" };

        var response = UserProfileResponse.From(user);

        Assert.Equal("Alex", response.Name);
        Assert.Equal("lb", response.WeightUnits);
    }
}
