namespace BodyMetrica.Features.ReadingPhoto;

/// <summary>Removes misread numbers: an empty field is better than a wrong health value.</summary>
public static class PlausibleReading
{
    private const decimal PoundsInKg = 2.20462m;

    public static ReadingPhotoResponse Filter(ReadingPhotoType type, ReadingPhotoResponse reading) =>
        type == ReadingPhotoType.BloodPressure ? BloodPressure(reading) : Weight(reading);

    private static ReadingPhotoResponse BloodPressure(ReadingPhotoResponse reading)
    {
        var systolic = InRange(reading.Systolic, 50, 299);
        var diastolic = InRange(reading.Diastolic, 20, 200);

        // One of the two is wrong, and there is no way to tell which.
        if (systolic <= diastolic)
            systolic = diastolic = null;

        return new ReadingPhotoResponse
        {
            Systolic = systolic,
            Diastolic = diastolic,
            Pulse = InRange(reading.Pulse, 20, 250)
        };
    }

    private static ReadingPhotoResponse Weight(ReadingPhotoResponse reading)
    {
        var kg = reading.WeightUnit == PhotoWeightUnit.Lb ? reading.Weight / PoundsInKg : reading.Weight;
        // Without a unit the number may be pounds, so the upper limit is the one for pounds.
        var max = reading.WeightUnit == null ? 400 * PoundsInKg : 400;

        // Scales show pounds in steps of 0.1 or more, so 18.26 lb is a misread 182.6 lb.
        var misplacedPoint = reading.WeightUnit == PhotoWeightUnit.Lb && reading.Weight * 10 % 1 != 0;

        return kg >= 2 && kg <= max && !misplacedPoint
            ? new ReadingPhotoResponse { Weight = reading.Weight, WeightUnit = reading.WeightUnit }
            : new ReadingPhotoResponse();
    }

    private static int? InRange(int? value, int min, int max) => value >= min && value <= max ? value : null;
}
