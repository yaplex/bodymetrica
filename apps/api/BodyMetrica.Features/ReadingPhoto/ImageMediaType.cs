namespace BodyMetrica.Features.ReadingPhoto;

public static class ImageMediaType
{
    /// <summary>Goes by the content, because the client chooses the file name and content type. Null if unsupported.</summary>
    public static string? Detect(ReadOnlySpan<byte> file)
    {
        if (file.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
            return "image/jpeg";
        if (file.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
            return "image/png";
        if (file.Length >= 12 && file.StartsWith("RIFF"u8) && file[8..12].SequenceEqual("WEBP"u8))
            return "image/webp";
        return null;
    }
}
