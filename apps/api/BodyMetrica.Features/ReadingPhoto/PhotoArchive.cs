using System.Globalization;
using System.Text.Json;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace BodyMetrica.Features.ReadingPhoto;

/// <summary>A photo with what the AI answered and what the user got, to check and improve the accuracy later.</summary>
public record ArchivedPhoto(
    DateTimeOffset ReadAt,
    ReadingPhotoType Type,
    byte[] Photo,
    string MediaType,
    string Provider,
    string Model,
    IReadOnlyList<AiAnswer> Answers,
    ReadingPhotoResponse Result);

public interface IPhotoArchive
{
    Task SaveAsync(ArchivedPhoto photo, CancellationToken cancellationToken = default);
}

/// <summary>Used when no blob storage is configured.</summary>
public class NoPhotoArchive : IPhotoArchive
{
    public Task SaveAsync(ArchivedPhoto photo, CancellationToken cancellationToken = default) => Task.CompletedTask;
}

/// <summary>
/// Saves <c>yyyy-MM-dd/{id}/photo.jpg</c> and <c>result.json</c>. They don't say which user sent the photo.
/// The container must exist; a lifecycle rule on the storage account deletes old photos.
/// </summary>
public class BlobPhotoArchive(BlobContainerClient container) : IPhotoArchive
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { WriteIndented = true };

    public async Task SaveAsync(ArchivedPhoto photo, CancellationToken cancellationToken = default)
    {
        var day = photo.ReadAt.UtcDateTime.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var folder = $"{day}/{Guid.NewGuid():N}";
        var extension = photo.MediaType == "image/jpeg" ? "jpg" : photo.MediaType.Split('/')[1];
        var result = JsonSerializer.SerializeToUtf8Bytes(new
        {
            photo.ReadAt,
            Type = photo.Type.ToString(),
            photo.Provider,
            photo.Model,
            photo.Answers,
            photo.Result
        }, Json);

        await Task.WhenAll(
            Upload($"{folder}/photo.{extension}", photo.Photo, photo.MediaType),
            Upload($"{folder}/result.json", result, "application/json"));

        Task Upload(string name, byte[] content, string contentType) =>
            container.GetBlobClient(name).UploadAsync(BinaryData.FromBytes(content),
                new BlobUploadOptions { HttpHeaders = new BlobHttpHeaders { ContentType = contentType } }, cancellationToken);
    }
}
