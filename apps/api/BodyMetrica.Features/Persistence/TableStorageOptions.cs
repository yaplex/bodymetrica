namespace BodyMetrica.Features.Persistence;

public class TableStorageOptions
{
    public const string SectionName = "TableStorage";

    /// <summary>
    /// Used only when no "ConnectionStrings:BodyMetricaStorage" is configured: the table endpoint
    /// (e.g. https://myaccount.table.core.windows.net) accessed with DefaultAzureCredential / managed identity.
    /// </summary>
    public string? ServiceUri { get; set; }

    public string UsersTable { get; set; } = "Users";
    public string WeightLogsTable { get; set; } = "WeightLogs";
    public string BloodPressureLogsTable { get; set; } = "BloodPressureLogs";
}
