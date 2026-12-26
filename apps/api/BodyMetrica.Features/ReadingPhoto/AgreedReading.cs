namespace BodyMetrica.Features.ReadingPhoto;

/// <summary>Combines several reads of one photo: a number counts only when at least two reads agree on it.</summary>
public static class AgreedReading
{
    private const int MinAgreeing = 2;

    public static ReadingPhotoResponse From(IReadOnlyList<ReadingPhotoResponse> reads)
    {
        var weight = Agreed(reads.Select(x => x.Weight));

        // A read can miss the small unit on the display, so one is enough, as long as no other read contradicts it.
        var units = reads.Where(x => weight != null && x.Weight == weight && x.WeightUnit != null)
            .Select(x => x.WeightUnit).Distinct().ToList();

        return new ReadingPhotoResponse
        {
            Systolic = Agreed(reads.Select(x => x.Systolic)),
            Diastolic = Agreed(reads.Select(x => x.Diastolic)),
            Pulse = Agreed(reads.Select(x => x.Pulse)),
            Weight = weight,
            WeightUnit = units.Count == 1 ? units[0] : null
        };
    }

    private static T? Agreed<T>(IEnumerable<T?> values) where T : struct =>
        values.Where(x => x != null).GroupBy(x => x).FirstOrDefault(x => x.Count() >= MinAgreeing)?.Key;
}
