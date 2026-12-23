namespace BodyMetrica.Features.BloodPressure;

public static class BloodPressureClassifier
{
    /// <summary>The worse of systolic and diastolic decides the category.</summary>
    public static BloodPressureCategory Classify(int systolic, int diastolic) =>
        (systolic, diastolic) switch
        {
            ( >= 140, _) or (_, >= 90) => BloodPressureCategory.HighStage2,
            ( >= 130, _) or (_, >= 80) => BloodPressureCategory.HighStage1,
            ( >= 120, _) => BloodPressureCategory.Elevated,
            _ => BloodPressureCategory.Normal
        };
}
