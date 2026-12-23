using System.Text.Json.Serialization;

namespace BodyMetrica.Features.BloodPressure;

/// <summary>ACC/AHA blood pressure categories. Sent to clients by name.</summary>
[JsonConverter(typeof(JsonStringEnumConverter<BloodPressureCategory>))]
public enum BloodPressureCategory
{
    Normal,
    Elevated,
    HighStage1,
    HighStage2
}
