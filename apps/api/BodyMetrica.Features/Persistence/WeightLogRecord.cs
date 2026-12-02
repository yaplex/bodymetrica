using System.Runtime.Serialization;

namespace BodyMetrica.Features.Persistence;

public class WeightLogRecord : BodyMetricaRecord
{
    /// <summary>Table Storage has no decimal type, so the value is persisted as a double.</summary>
    public double WeightInKg { get; set; }

    [IgnoreDataMember]
    public decimal Weight
    {
        get => (decimal)WeightInKg;
        set => WeightInKg = (double)value;
    }

    public DateTimeOffset RecordDate { get; set; }
}
