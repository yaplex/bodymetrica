using SkiaSharp;

namespace BodyMetrica.Features.ReadingPhoto;

/// <summary>Corners of the display, as fractions (0 to 1) of the photo's width and height.</summary>
public record DisplayBox(double Left, double Top, double Right, double Bottom);

/// <summary>
/// A photo to zoom in on. AI services shrink every image to a small fixed size, so the display of a scale
/// on the floor is hard to read unless it is cut out first.
/// </summary>
public sealed class DisplayPhoto : IDisposable
{
    // Decoding takes 4 bytes of memory per pixel. The app sends at most 2400 x 2400.
    private const long MaxPixels = 10_000_000;
    private const int MinCropSide = 16;
    private const int JpegQuality = 90;

    private readonly SKBitmap _photo;

    private DisplayPhoto(SKBitmap photo) => _photo = photo;

    public static DisplayPhoto Open(byte[] file)
    {
        using var data = SKData.CreateCopy(file);
        using var codec = SKCodec.Create(data) ?? throw new InvalidDataException("The photo can't be decoded.");
        if ((long)codec.Info.Width * codec.Info.Height > MaxPixels)
            throw new InvalidDataException("The photo has too many pixels.");

        return new DisplayPhoto(SKBitmap.Decode(codec) ?? throw new InvalidDataException("The photo can't be decoded."));
    }

    /// <summary>
    /// Cuts out the display as a JPEG, with a margin on each side as a fraction of the display's own size.
    /// Null when the box is not a usable part of the photo.
    /// </summary>
    public byte[]? CutOut(DisplayBox box, double margin)
    {
        var marginX = (box.Right - box.Left) * margin;
        var marginY = (box.Bottom - box.Top) * margin;
        var area = new SKRectI(
            ToPixel(box.Left - marginX, _photo.Width), ToPixel(box.Top - marginY, _photo.Height),
            ToPixel(box.Right + marginX, _photo.Width), ToPixel(box.Bottom + marginY, _photo.Height));
        if (area.Width < MinCropSide || area.Height < MinCropSide)
            return null;

        using var part = new SKBitmap();
        if (!_photo.ExtractSubset(part, area))
            return null;
        using var jpeg = part.Encode(SKEncodedImageFormat.Jpeg, JpegQuality);
        return jpeg?.ToArray();
    }

    public void Dispose() => _photo.Dispose();

    private static int ToPixel(double fraction, int size) => (int)Math.Round(Math.Clamp(fraction, 0, 1) * size);
}
