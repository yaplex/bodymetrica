using System.Text.Json;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using BodyMetrica.Features.ReadingPhoto;
using Moq;

namespace BodyMetrica.UnitTests.Features;

public class PhotoArchiveTests
{
    [Theory]
    [InlineData(120, 80, 65, PhotoStatus.Recognized)]
    [InlineData(120, 80, null, PhotoStatus.Partial)]
    [InlineData(null, null, 65, PhotoStatus.Partial)]
    [InlineData(null, null, null, PhotoStatus.Unrecognized)]
    public void BloodPressure_Status(int? systolic, int? diastolic, int? pulse, PhotoStatus status) =>
        Assert.Equal(status, Photo(ReadingPhotoType.BloodPressure,
            new ReadingPhotoResponse { Systolic = systolic, Diastolic = diastolic, Pulse = pulse }).Status);

    [Theory]
    [InlineData(65, PhotoWeightUnit.Kg, PhotoStatus.Recognized)]
    [InlineData(65, null, PhotoStatus.Partial)]
    [InlineData(null, null, PhotoStatus.Unrecognized)]
    public void Weight_Status(int? weight, PhotoWeightUnit? unit, PhotoStatus status) =>
        Assert.Equal(status, Photo(ReadingPhotoType.Weight,
            new ReadingPhotoResponse { Weight = weight, WeightUnit = unit }).Status);

    [Fact]
    public async Task RecognizedPhoto_IsSavedInItsStatusFolder()
    {
        var result = await Save(Photo(ReadingPhotoType.Weight,
            new ReadingPhotoResponse { Weight = 65.1m, WeightUnit = PhotoWeightUnit.Kg }), "recognized");

        Assert.Equal("Recognized", result.GetProperty("status").GetString());
        Assert.Equal(65.1m, result.GetProperty("result").GetProperty("weight").GetDecimal());
    }

    [Fact]
    public async Task FailedPhoto_IsSavedInItsStatusFolder_WithTheError()
    {
        var result = await Save(Photo(ReadingPhotoType.Weight, null) with { Error = "timeout" }, "failed");

        Assert.Equal("Failed", result.GetProperty("status").GetString());
        Assert.Equal("timeout", result.GetProperty("error").GetString());
    }

    /// <summary>Checks where the two files are saved and returns result.json.</summary>
    private static async Task<JsonElement> Save(ArchivedPhoto photo, string folder)
    {
        var saved = new Dictionary<string, BinaryData>();
        var container = new Mock<BlobContainerClient>();
        container.Setup(x => x.GetBlobClient(It.IsAny<string>())).Returns((string name) =>
        {
            var blob = new Mock<BlobClient>();
            blob.Setup(x => x.UploadAsync(It.IsAny<BinaryData>(), It.IsAny<BlobUploadOptions>(), It.IsAny<CancellationToken>()))
                .Callback((BinaryData content, BlobUploadOptions _, CancellationToken _) => saved[name] = content);
            return blob.Object;
        });

        await new BlobPhotoArchive(container.Object).SaveAsync(photo, TestContext.Current.CancellationToken);

        Assert.Equal(2, saved.Count);
        Assert.Single(saved.Keys, x => x.EndsWith("/photo.jpg"));
        Assert.All(saved.Keys, x => Assert.Matches($"^{folder}/2026-12-26/[0-9a-f]{{32}}/", x));
        return saved.Single(x => x.Key.EndsWith("/result.json")).Value.ToObjectFromJson<JsonElement>();
    }

    private static ArchivedPhoto Photo(ReadingPhotoType type, ReadingPhotoResponse? result) =>
        new(new DateTimeOffset(2026, 12, 26, 10, 0, 0, TimeSpan.Zero), type, [1], "image/jpeg", "provider", "model", [], result);
}
