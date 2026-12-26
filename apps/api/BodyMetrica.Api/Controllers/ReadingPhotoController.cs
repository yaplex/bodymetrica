using System.ComponentModel.DataAnnotations;
using BodyMetrica.Features.ReadingPhoto;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace BodyMetrica.Api.Controllers;

[ApiController]
[Route("[controller]")]
public class ReadingPhotoController(IMediator mediator) : ControllerBase
{
    private const int MaxPhotoBytes = 5 * 1024 * 1024;
    private const int MaxRequestBytes = MaxPhotoBytes + 64 * 1024;

    /// <summary>Returns the numbers in a photo of a monitor or scale. The reading itself is not saved.</summary>
    [HttpPost]
    [RequestSizeLimit(MaxRequestBytes)]
    // The threshold keeps the photo in memory: by default, larger uploads go through a temporary file.
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes, MemoryBufferThreshold = MaxRequestBytes)]
    public async Task<IActionResult> Post(IFormFile photo, [FromForm, Required] ReadingPhotoType? type,
        CancellationToken cancellationToken)
    {
        if (photo.Length > MaxPhotoBytes)
            return Problem("The photo is larger than 5 MB.", statusCode: StatusCodes.Status413PayloadTooLarge);

        using var content = new MemoryStream((int)photo.Length);
        await photo.CopyToAsync(content, cancellationToken);

        var result = await mediator.Send(
            new ReadPhotoCommand { Type = type!.Value, Photo = content.ToArray() }, cancellationToken);
        if (result.IsSuccess)
            return Ok(result.Value);

        var error = result.Errors[0];
        return error switch
        {
            // The title tells the UI that this is not the general rate limit, which also returns 429.
            DailyPhotoLimitError => Problem(error.Message, title: "DailyPhotoLimit",
                statusCode: StatusCodes.Status429TooManyRequests),
            PhotoReaderUnavailableError => Problem(error.Message, statusCode: StatusCodes.Status503ServiceUnavailable),
            _ => Problem(error.Message, statusCode: StatusCodes.Status400BadRequest)
        };
    }
}
