using BodyMetrica.Features.Common;
using BodyMetrica.Features.Persistence;
using FluentResults;
using MediatR;
using Microsoft.Extensions.Options;
using Serilog;

namespace BodyMetrica.Features.ReadingPhoto;

/// <summary>Reads the numbers in a photo of a monitor or scale. The photo and the numbers are never logged.</summary>
public class ReadPhotoCommandHandler(
    IAuth0 auth0,
    IPhotoUsageRepository usage,
    IPhotoReader reader,
    IPhotoArchive archive,
    IOptions<ReadingPhotoOptions> options,
    TimeProvider time,
    ILogger logger) : IRequestHandler<ReadPhotoCommand, Result<ReadingPhotoResponse>>
{
    private static readonly TimeSpan ArchiveTimeout = TimeSpan.FromSeconds(5);

    public async Task<Result<ReadingPhotoResponse>> Handle(ReadPhotoCommand request, CancellationToken cancellationToken)
    {
        var mediaType = ImageMediaType.Detect(request.Photo);
        if (mediaType == null)
            return Result.Fail(new UnsupportedPhotoError());

        var provider = options.Value.ActiveProvider;
        if (provider == null)
        {
            logger.Error("Photo reading is not configured: check the {Provider} settings in ReadingPhoto",
                options.Value.Provider);
            return Result.Fail(new PhotoReaderUnavailableError());
        }

        try
        {
            var now = time.GetUtcNow();
            var today = DateOnly.FromDateTime(now.UtcDateTime);
            if (!await usage.TryUseAsync(auth0.GetLoggedInUserId(), today, options.Value.DailyLimitPerUser, cancellationToken))
                return Result.Fail(new DailyPhotoLimitError());

            var photo = new ArchivedPhoto(now, request.Type, request.Photo, mediaType,
                options.Value.Provider, provider.Model, Answers: [], Result: null);
            try
            {
                var (reading, answers) = await reader.ReadAsync(request.Type, request.Photo, mediaType, cancellationToken);
                var result = PlausibleReading.Filter(request.Type, reading);
                photo = photo with { Answers = answers, Result = result };
                return result;
            }
            catch (Exception ex)
            {
                photo = photo with { Error = $"{ex.GetType().Name}: {ex.Message}" };
                throw;
            }
            finally
            {
                // A user who closed the page didn't get a failed read.
                if (photo.Result != null || !cancellationToken.IsCancellationRequested)
                    await Archive(photo);
            }
        }
        catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
        {
            logger.Error(ex, "Failed to read a {Type} photo with {Provider}", request.Type, options.Value.Provider);
            return Result.Fail(new PhotoReaderUnavailableError());
        }
    }

    /// <summary>The user gets the numbers even when the photo can't be saved.</summary>
    private async Task Archive(ArchivedPhoto photo)
    {
        try
        {
            using var timeout = new CancellationTokenSource(ArchiveTimeout);
            await archive.SaveAsync(photo, timeout.Token);
        }
        catch (Exception ex)
        {
            logger.Warning(ex, "Failed to save a {Type} photo for later checks", photo.Type);
        }
    }
}
