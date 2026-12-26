namespace BodyMetrica.Features.ReadingPhoto;

public class ReadingPhotoOptions
{
    public const string SectionName = "ReadingPhoto";

    /// <summary>The key in <see cref="Providers"/> of the AI service to use.</summary>
    public string Provider { get; set; } = string.Empty;

    public Dictionary<string, AiProviderOptions> Providers { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    /// <summary>Photos per user per day (UTC). Failed reads count too, because they can also cost money.</summary>
    public int DailyLimitPerUser { get; set; } = 20;

    public int TimeoutSeconds { get; set; } = 30;

    /// <summary>
    /// Blob endpoint (e.g. https://myaccount.blob.core.windows.net) of the storage for photos and AI answers.
    /// Photos are not kept when it is empty.
    /// </summary>
    public string? BlobServiceUri { get; set; }

    public string PhotosContainer { get; set; } = "reading-photos";

    /// <summary>The selected provider, or null when it is unknown or has a setting missing.</summary>
    public AiProviderOptions? ActiveProvider =>
        Providers.TryGetValue(Provider, out var provider)
        && !string.IsNullOrWhiteSpace(provider.ApiKey)
        && !string.IsNullOrWhiteSpace(provider.Model)
        && Uri.IsWellFormedUriString(provider.ChatCompletionsUrl, UriKind.Absolute)
            ? provider
            : null;
}

/// <summary>An AI service with an OpenAI-compatible chat completions API.</summary>
public class AiProviderOptions
{
    public string ChatCompletionsUrl { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;

    /// <summary>Secret: .NET User Secrets locally, a Container App secret in Azure. Never in appsettings.</summary>
    public string? ApiKey { get; set; }

    /// <summary>
    /// Sends OpenRouter's routing options, so that photos only go to hosts that don't keep them.
    /// Other services don't know these options.
    /// </summary>
    public bool RequireZeroDataRetention { get; set; }
}
