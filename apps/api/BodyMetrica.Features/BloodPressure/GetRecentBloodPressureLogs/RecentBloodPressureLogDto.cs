using BodyMetrica.Features.Persistence;

namespace BodyMetrica.Features.BloodPressure.GetRecentBloodPressureLogs;

public class RecentBloodPressureLogDto
{
    public string Id { get; set; } = string.Empty;
    public int Systolic { get; set; }
    public int Diastolic { get; set; }
    public int Pulse { get; set; }
    public BloodPressureCategory Category { get; set; }
    public string? Note { get; set; }
    public DateTimeOffset RecordDate { get; set; }

    public static RecentBloodPressureLogDto From(BloodPressureLogRecord record) => new()
    {
        Id = record.Id,
        Systolic = record.Systolic,
        Diastolic = record.Diastolic,
        Pulse = record.Pulse,
        Category = BloodPressureClassifier.Classify(record.Systolic, record.Diastolic),
        Note = record.Note,
        RecordDate = record.RecordDate
    };
}
