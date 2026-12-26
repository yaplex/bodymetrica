using System.Text.Json.Serialization;
using FluentResults;
using MediatR;

namespace BodyMetrica.Features.ReadingPhoto;

public enum ReadingPhotoType
{
    BloodPressure,
    Weight
}

public class ReadPhotoCommand : IRequest<Result<ReadingPhotoResponse>>
{
    public required ReadingPhotoType Type { get; init; }
    public required byte[] Photo { get; init; }
}

[JsonConverter(typeof(JsonStringEnumConverter<PhotoWeightUnit>))]
public enum PhotoWeightUnit
{
    [JsonStringEnumMemberName("kg")] Kg,
    [JsonStringEnumMemberName("lb")] Lb
}

/// <summary>The numbers found in a photo. Null means it could not be read; nothing is ever guessed.</summary>
public record ReadingPhotoResponse
{
    public int? Systolic { get; init; }
    public int? Diastolic { get; init; }
    public int? Pulse { get; init; }

    /// <summary>As on the display, in <see cref="WeightUnit"/>.</summary>
    public decimal? Weight { get; init; }

    /// <summary>Null when the display doesn't show a unit.</summary>
    public PhotoWeightUnit? WeightUnit { get; init; }
}

public class UnsupportedPhotoError() : Error("The photo must be a JPEG, PNG or WebP image.");

public class DailyPhotoLimitError() : Error("The daily photo limit is reached.");

public class PhotoReaderUnavailableError() : Error("Photos can't be read right now.");
