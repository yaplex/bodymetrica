namespace BodyMetrica.Features.Persistence;

public static class TableKeys
{
    /// <summary>
    /// RowKey that sorts newest-first: inverted UTC ticks of the record date, plus a unique suffix
    /// so two records with the same timestamp don't collide.
    /// </summary>
    public static string NewestFirstRowKey(DateTimeOffset recordDate)
    {
        var invertedTicks = DateTimeOffset.MaxValue.UtcTicks - recordDate.UtcTicks;
        return $"{invertedTicks:D19}_{Guid.NewGuid():N}";
    }
}
