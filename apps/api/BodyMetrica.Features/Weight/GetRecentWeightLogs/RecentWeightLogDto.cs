using BodyMetrica.Features.Persistence;

namespace BodyMetrica.Features.Weight.GetRecentWeightLogs;

public class RecentWeightLogDto
{
    public string Id { get; set; } = string.Empty;
    public decimal Weight { get; set; }
    public DateTimeOffset RecordDate { get; set; }

    public static RecentWeightLogDto From(WeightLogRecord record) => new()
    {
        Id = record.Id,
        Weight = record.Weight,
        RecordDate = record.RecordDate
    };
}
