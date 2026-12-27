using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using BodyMetrica.Features.Common;
using BodyMetrica.Features.Persistence;
using BodyMetrica.Features.ReadingPhoto;
using FluentResults;
using Microsoft.Extensions.Options;
using Moq;
using Serilog;
using SkiaSharp;

namespace BodyMetrica.UnitTests.Features;

// Runs the handler with the real reader; only the AI service's HTTP answer and the daily count are faked.
public class ReadPhotoTests
{
    private static readonly byte[] Jpeg = CreateJpeg(400, 300);

    private readonly ReadingPhotoOptions _options = new()
    {
        Provider = "DigitalOcean",
        DailyLimitPerUser = 20,
        Providers =
        {
            ["DigitalOcean"] = new AiProviderOptions
                { ChatCompletionsUrl = "https://do.example/chat", Model = "do-model", ApiKey = "do-key" },
            ["OpenRouter"] = new AiProviderOptions
            {
                ChatCompletionsUrl = "https://or.example/chat", Model = "or-model", ApiKey = "or-key",
                RequireZeroDataRetention = true
            }
        }
    };

    private readonly Mock<IPhotoUsageRepository> _usage = new();
    private readonly Mock<IPhotoArchive> _archive = new();
    private readonly Mock<ILogger> _logger = new();
    private readonly FakeAiService _ai = new();

    public ReadPhotoTests()
    {
        _usage.Setup(x => x.TryUseAsync("user", It.IsAny<DateOnly>(), 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
    }

    [Fact]
    public async Task BloodPressure_ReturnsAllNumbers()
    {
        _ai.Answer = """{"systolic": 120, "diastolic": 80, "pulse": 65}""";

        var reading = await ReadSuccessfully(ReadingPhotoType.BloodPressure);

        Assert.Equal(new ReadingPhotoResponse { Systolic = 120, Diastolic = 80, Pulse = 65 }, reading);
    }

    [Theory]
    [InlineData("""{"weight": 65.1, "unit": "kg"}""", "65.1", PhotoWeightUnit.Kg)]
    [InlineData("""{"weight": 143.5, "unit": "lbs"}""", "143.5", PhotoWeightUnit.Lb)]
    [InlineData("""{"weight": 65.1, "unit": null}""", "65.1", null)]
    [InlineData("```json\n{\"weight\": 65.1, \"unit\": \"kg\"}\n```", "65.1", PhotoWeightUnit.Kg)]
    public async Task Weight_ReturnsTheNumberAndUnitOnTheDisplay(string answer, string weight, PhotoWeightUnit? unit)
    {
        _ai.Answer = answer;

        var reading = await ReadSuccessfully(ReadingPhotoType.Weight);

        Assert.Equal(new ReadingPhotoResponse { Weight = decimal.Parse(weight, CultureInfo.InvariantCulture), WeightUnit = unit }, reading);
    }

    [Theory]
    [InlineData("""{"systolic": 120, "diastolic": 80, "pulse": null}""", 120, 80, null)]
    [InlineData("""{"systolic": null, "diastolic": 80, "pulse": 65}""", null, 80, 65)]
    [InlineData("""{"systolic": null, "diastolic": null, "pulse": null}""", null, null, null)]
    [InlineData("""{"systolic": 80, "diastolic": 120, "pulse": 65}""", null, null, 65)]
    [InlineData("""{"systolic": 80, "diastolic": 80, "pulse": 65}""", null, null, 65)]
    [InlineData("""{"systolic": 1200, "diastolic": 80, "pulse": 0}""", null, 80, null)]
    [InlineData("""{"systolic": "120", "diastolic": 80.5, "pulse": -65}""", null, null, null)]
    [InlineData("{}", null, null, null)]
    public async Task BloodPressure_LeavesOutUnreadAndImplausibleNumbers(string answer, int? systolic, int? diastolic, int? pulse)
    {
        _ai.Answer = answer;

        var reading = await ReadSuccessfully(ReadingPhotoType.BloodPressure);

        Assert.Equal(new ReadingPhotoResponse { Systolic = systolic, Diastolic = diastolic, Pulse = pulse }, reading);
    }

    [Theory]
    [InlineData("""{"weight": null, "unit": "kg"}""")]
    [InlineData("""{"weight": 651, "unit": "kg"}""")]
    [InlineData("""{"weight": 0, "unit": "lb"}""")]
    [InlineData("""{"weight": 18.26, "unit": "lb"}""")]
    [InlineData("""{"weight": 1e30, "unit": null}""")]
    public async Task Weight_LeavesOutUnreadAndImplausibleNumbers(string answer)
    {
        _ai.Answer = answer;

        Assert.Equal(new ReadingPhotoResponse(), await ReadSuccessfully(ReadingPhotoType.Weight));
    }

    [Theory]
    [InlineData("DigitalOcean", "https://do.example/chat", "do-key", "do-model", false)]
    [InlineData("OpenRouter", "https://or.example/chat", "or-key", "or-model", true)]
    [InlineData("openrouter", "https://or.example/chat", "or-key", "or-model", true)]
    public async Task ProviderSetting_SelectsTheService(string provider, string url, string key, string model, bool zeroRetention)
    {
        _options.Provider = provider;

        await ReadSuccessfully(ReadingPhotoType.BloodPressure);

        Assert.All(_ai.Calls, call =>
        {
            Assert.Equal(url, call.Url);
            Assert.Equal($"Bearer {key}", call.Authorization);
            Assert.Equal(model, call.Body.GetProperty("model").GetString());
            Assert.Equal(zeroRetention, call.Body.TryGetProperty("provider", out var routing)
                                        && routing.GetProperty("zdr").GetBoolean());
        });
    }

    [Fact]
    public async Task ReadsTheWholePhotoOnce_AndTheDisplayTwiceZoomedIn()
    {
        await ReadSuccessfully(ReadingPhotoType.Weight);

        // The display is 40 x 30 pixels at (200, 150); the margins are 30% and 100% of that on each side.
        Assert.Equal([(64, 48), (120, 90), (400, 300), (400, 300)], _ai.Calls.Select(x => x.ImageSize).Order());
    }

    [Theory]
    [InlineData("18.6 lb", "182.6 lb", "182.6 lb", 182.6, PhotoWeightUnit.Lb)]
    [InlineData("182.6", "18.6 lb", "182.6 lb", 182.6, PhotoWeightUnit.Lb)]
    [InlineData("182.6", "182.6", "182.6", 182.6, null)]
    [InlineData("182.6 kg", "182.6 lb", "18.6 lb", 182.6, null)]
    [InlineData("18.6 lb", "182.6 lb", "162.6 lb", null, null)]
    [InlineData("182.6 lb", "", "", null, null)]
    public async Task OnlyNumbersThatTwoReadsAgreeOn_AreReturned(string whole, string zoomed1, string zoomed2,
        double? weight, PhotoWeightUnit? unit)
    {
        _ai.Answers = new[] { whole, zoomed1, zoomed2 }.Select(read =>
        {
            var parts = read.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            return $$"""{"weight": {{parts.ElementAtOrDefault(0) ?? "null"}}, "unit": "{{parts.ElementAtOrDefault(1)}}"}""";
        }).ToArray();

        var reading = await ReadSuccessfully(ReadingPhotoType.Weight);

        Assert.Equal(weight, (double?)reading.Weight);
        Assert.Equal(unit, reading.WeightUnit);
    }

    [Theory]
    [InlineData("""{"x0": null, "y0": null, "x1": null, "y1": null}""")]
    [InlineData("""{"x0": 0.6, "y0": 0.6, "x1": 0.5, "y1": 0.5}""")]
    [InlineData("""{"x0": 0.5, "y0": 0.5, "x1": 0.5, "y1": 0.5}""")]
    public async Task WithoutAUsableDisplay_NothingIsReturned(string box)
    {
        _ai.Answer = """{"weight": 65.1, "unit": "kg"}""";
        _ai.DisplayBox = box;

        Assert.Equal(new ReadingPhotoResponse(), await ReadSuccessfully(ReadingPhotoType.Weight));
    }

    [Fact]
    public async Task DisplayOnAScaleOf1000_IsUnderstood()
    {
        _ai.DisplayBox = """{"x0": 500, "y0": 500, "x1": 600, "y1": 600}""";

        await ReadSuccessfully(ReadingPhotoType.Weight);

        Assert.Contains((64, 48), _ai.Calls.Select(x => x.ImageSize));
    }

    [Theory]
    [InlineData("""{"x0": 500, "y0": 500, "x1": 600, "y2": 600}""")]
    [InlineData("""{"x0": 500, "y0": 500, "x2": 600, "y2": 600}""")]
    public async Task DisplayWithOtherCornerNames_IsUnderstood(string box)
    {
        _ai.DisplayBox = box;

        await ReadSuccessfully(ReadingPhotoType.Weight);

        Assert.Contains((64, 48), _ai.Calls.Select(x => x.ImageSize));
    }

    [Fact]
    public async Task TooManyPixels_AreNotSentToTheAiService()
    {
        Assert.IsType<PhotoReaderUnavailableError>(await ReadUnsuccessfully(CreateJpeg(5000, 2100)));
        Assert.Empty(_ai.Calls);
    }

    [Theory]
    [InlineData(HttpStatusCode.InternalServerError, "{}")]
    [InlineData(HttpStatusCode.OK, "I can't read this photo of secret 120/80.")]
    [InlineData(HttpStatusCode.OK, "{ secret 120/80 }")]
    public async Task FailedCall_IsUnavailable_AndTheAnswerIsNotLogged(HttpStatusCode status, string answer)
    {
        _ai.Status = status;
        _ai.Answer = answer;

        Assert.IsType<PhotoReaderUnavailableError>(await ReadUnsuccessfully(Jpeg));

        var logged = string.Concat(_logger.Invocations.SelectMany(x => x.Arguments));
        Assert.Contains("Failed to read", logged);
        Assert.DoesNotContain("secret", logged);
        _archive.Verify(x => x.SaveAsync(It.Is<ArchivedPhoto>(p =>
            p.Status == PhotoStatus.Failed && p.Photo == Jpeg && p.Result == null
            && !string.IsNullOrEmpty(p.Error) && !p.Error.Contains("secret")), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task FailedCall_WithAFailedArchive_IsStillUnavailable()
    {
        _ai.Status = HttpStatusCode.InternalServerError;
        _archive.Setup(x => x.SaveAsync(It.IsAny<ArchivedPhoto>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("storage is down"));

        Assert.IsType<PhotoReaderUnavailableError>(await ReadUnsuccessfully(Jpeg));
    }

    [Fact]
    public async Task Photo_IsArchived_WithTheAnswersAndTheResult()
    {
        _ai.Answer = """{"weight": 18.26, "unit": "lb"}""";

        await ReadSuccessfully(ReadingPhotoType.Weight);

        _archive.Verify(x => x.SaveAsync(It.Is<ArchivedPhoto>(p =>
            p.Type == ReadingPhotoType.Weight && p.Photo == Jpeg && p.MediaType == "image/jpeg"
            && p.Provider == "DigitalOcean" && p.Model == "do-model"
            && p.Answers.Count == 4 && p.Answers.Count(a => a.Text == _ai.Answer) == 3
            && p.Result == new ReadingPhotoResponse()), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task FailedArchive_DoesNotAffectTheUser()
    {
        _ai.Answer = """{"weight": 65.1, "unit": "kg"}""";
        _archive.Setup(x => x.SaveAsync(It.IsAny<ArchivedPhoto>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("storage is down"));

        Assert.Equal(65.1m, (await ReadSuccessfully(ReadingPhotoType.Weight)).Weight);
    }

    [Theory]
    [InlineData("DigitalOcean", null)]
    [InlineData("Unknown", "do-key")]
    public async Task MissingSettings_AreUnavailable_AndDontCount(string provider, string? key)
    {
        _options.Provider = provider;
        _options.Providers["DigitalOcean"].ApiKey = key;

        Assert.IsType<PhotoReaderUnavailableError>(await ReadUnsuccessfully(Jpeg));
        _usage.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task OverTheDailyLimit_DoesNotCallTheAiService()
    {
        _usage.Setup(x => x.TryUseAsync("user", It.IsAny<DateOnly>(), 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        Assert.IsType<DailyPhotoLimitError>(await ReadUnsuccessfully(Jpeg));
        Assert.Empty(_ai.Calls);
    }

    [Fact]
    public async Task UnsupportedFile_IsRejected_AndDoesNotCount()
    {
        Assert.IsType<UnsupportedPhotoError>(await ReadUnsuccessfully("GIF89a"u8.ToArray()));
        Assert.Empty(_ai.Calls);
        _usage.VerifyNoOtherCalls();
    }

    private async Task<ReadingPhotoResponse> ReadSuccessfully(ReadingPhotoType type)
    {
        var result = await Read(type, Jpeg);
        Assert.True(result.IsSuccess);
        return result.Value;
    }

    private async Task<IError> ReadUnsuccessfully(byte[] photo) =>
        Assert.Single((await Read(ReadingPhotoType.BloodPressure, photo)).Errors);

    private Task<Result<ReadingPhotoResponse>> Read(ReadingPhotoType type, byte[] photo)
    {
        var auth0 = Mock.Of<IAuth0>(x => x.GetLoggedInUserId() == "user");
        var options = Options.Create(_options);
        var reader = new ChatCompletionsPhotoReader(new HttpClient(_ai), options);
        var handler = new ReadPhotoCommandHandler(auth0, _usage.Object, reader, _archive.Object, options, TimeProvider.System, _logger.Object);
        return handler.Handle(new ReadPhotoCommand { Type = type, Photo = photo }, TestContext.Current.CancellationToken);
    }

    private static byte[] CreateJpeg(int width, int height)
    {
        using var bitmap = new SKBitmap(width, height);
        bitmap.Erase(SKColors.White);
        using var jpeg = bitmap.Encode(SKEncodedImageFormat.Jpeg, 80);
        return jpeg.ToArray();
    }

    private sealed record AiCall(string Url, string Authorization, JsonElement Body, (int Width, int Height) ImageSize);

    private sealed class FakeAiService : HttpMessageHandler
    {
        private int _reads = -1;

        /// <summary>The answer to every read, unless <see cref="Answers"/> has one per read.</summary>
        public string Answer { get; set; } = "{}";
        public string[]? Answers { get; set; }
        public string DisplayBox { get; set; } = """{"x0": 0.5, "y0": 0.5, "x1": 0.6, "y1": 0.6}""";
        public HttpStatusCode Status { get; set; } = HttpStatusCode.OK;
        public ConcurrentQueue<AiCall> Calls { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = JsonSerializer.Deserialize<JsonElement>(await request.Content!.ReadAsStringAsync(cancellationToken));
            var messages = body.GetProperty("messages");
            var image = messages[1].GetProperty("content")[1].GetProperty("image_url").GetProperty("url").GetString()!;
            Assert.StartsWith("data:image/jpeg;base64,", image);
            var size = SKBitmap.DecodeBounds(Convert.FromBase64String(image.Split(',')[1]));
            Calls.Enqueue(new AiCall(request.RequestUri!.ToString(), request.Headers.Authorization!.ToString(), body,
                (size.Width, size.Height)));

            var findsDisplay = messages[0].GetProperty("content").GetString()!.StartsWith("Find the digital display");
            var answer = findsDisplay ? DisplayBox : Answers?[Interlocked.Increment(ref _reads)] ?? Answer;
            var completion = JsonSerializer.Serialize(new { choices = new[] { new { message = new { content = answer } } } });
            return new HttpResponseMessage(Status) { Content = new StringContent(completion, Encoding.UTF8, "application/json") };
        }
    }
}
