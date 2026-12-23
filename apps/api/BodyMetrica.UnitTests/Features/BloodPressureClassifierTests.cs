using System.Text.Json;
using BodyMetrica.Features.BloodPressure;
using BodyMetrica.Features.BloodPressure.GetRecentBloodPressureLogs;

namespace BodyMetrica.UnitTests.Features;

public class BloodPressureClassifierTests
{
    [Theory]
    [InlineData(119, 79, BloodPressureCategory.Normal)]
    [InlineData(120, 79, BloodPressureCategory.Elevated)]
    [InlineData(129, 79, BloodPressureCategory.Elevated)]
    [InlineData(130, 79, BloodPressureCategory.HighStage1)]
    [InlineData(119, 80, BloodPressureCategory.HighStage1)]
    [InlineData(139, 89, BloodPressureCategory.HighStage1)]
    [InlineData(140, 79, BloodPressureCategory.HighStage2)]
    [InlineData(119, 90, BloodPressureCategory.HighStage2)]
    public void Classify_Uses_The_Worse_Of_Systolic_And_Diastolic(int systolic, int diastolic, BloodPressureCategory expected)
    {
        Assert.Equal(expected, BloodPressureClassifier.Classify(systolic, diastolic));
    }

    [Fact]
    public void Category_Is_Serialized_By_Name()
    {
        var dto = new RecentBloodPressureLogDto { Category = BloodPressureCategory.HighStage1 };

        var json = JsonSerializer.Serialize(dto, JsonSerializerOptions.Web);

        Assert.Contains("\"category\":\"HighStage1\"", json);
    }
}
