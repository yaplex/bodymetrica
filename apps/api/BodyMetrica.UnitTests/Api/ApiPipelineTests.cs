using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace BodyMetrica.UnitTests.Api;

// Runs the real middleware pipeline in memory. No test reaches storage or Auth0.
public sealed class ApiPipelineTests : IDisposable
{
    private const int AuthenticatedPermitLimit = 5;
    private const int AnonymousPermitLimit = 3;
    private const string Issuer = "https://auth.bodymetrica.com/";
    private const string AppOrigin = "https://app.bodymetrica.com";
    private static readonly SymmetricSecurityKey SigningKey = new(new byte[32]);

    private readonly WebApplicationFactory<Program> _factory;
    private readonly HttpClient _client;

    public ApiPipelineTests()
    {
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseEnvironment("Production");
            host.UseSetting("ConnectionStrings:BodyMetricaStorage", "UseDevelopmentStorage=true");
            host.UseSetting("ReadingPhoto:Providers:DigitalOcean:ApiKey", "");
            host.UseSetting("RateLimiting:AuthenticatedPermitLimit", AuthenticatedPermitLimit.ToString());
            host.UseSetting("RateLimiting:AnonymousPermitLimit", AnonymousPermitLimit.ToString());
            host.UseSetting("RateLimiting:WindowSeconds", "3600");
            host.ConfigureServices(services =>
                services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
                {
                    options.ConfigurationManager = null;
                    options.Configuration = new OpenIdConnectConfiguration { Issuer = Issuer };
                    options.TokenValidationParameters.ValidIssuer = Issuer;
                    options.TokenValidationParameters.IssuerSigningKey = SigningKey;
                }));
        });
        _client = _factory.CreateClient();
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    [Theory]
    [InlineData("GET", "/WeightLog")]
    [InlineData("GET", "/BloodPressureLog")]
    [InlineData("GET", "/UserProfile")]
    [InlineData("POST", "/ReadingPhoto")]
    public async Task ProtectedEndpoint_WithoutToken_Returns401(string method, string path)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await Send(new HttpMethod(method), path)).StatusCode);
    }

    [Fact]
    public async Task ProtectedEndpoint_WithValidToken_PassesAuthentication()
    {
        // The malformed body stops at model binding, which runs only after authorization.
        var response = await Send(HttpMethod.Post, "/WeightLog", user: "a", body: "not json");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData(AppOrigin, true)]
    [InlineData("https://evil.example", false)]
    public async Task Preflight_AllowsOnlyTheApp(string origin, bool allowed)
    {
        var request = new HttpRequestMessage(HttpMethod.Options, "/WeightLog");
        request.Headers.Add("Origin", origin);
        request.Headers.Add("Access-Control-Request-Method", "POST");
        request.Headers.Add("Access-Control-Request-Headers", "authorization,content-type");

        var response = await _client.SendAsync(request, TestContext.Current.CancellationToken);

        Assert.Equal(allowed ? [origin] : [], AllowedOrigin(response));
    }

    [Fact]
    public async Task OverTheLimit_Returns429_ThatTheBrowserCanRead()
    {
        await UseUpLimit(ip: "203.0.113.1");

        var response = await Send(HttpMethod.Get, "/WeightLog", ip: "203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        Assert.NotNull(response.Headers.RetryAfter);
        Assert.Equal([AppOrigin], AllowedOrigin(response));
    }

    [Fact]
    public async Task AnonymousLimit_IsPerIngressReportedIp()
    {
        await UseUpLimit(ip: "203.0.113.1");

        var spoofed = await Send(HttpMethod.Get, "/WeightLog", ip: "198.51.100.9, 203.0.113.1");
        var otherIp = await Send(HttpMethod.Get, "/WeightLog", ip: "203.0.113.2");

        Assert.Equal(HttpStatusCode.TooManyRequests, spoofed.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, otherIp.StatusCode);
    }

    [Fact]
    public async Task AuthenticatedLimit_IsPerUser()
    {
        await UseUpLimit(ip: "203.0.113.1", user: "a");

        var sameUser = await Send(HttpMethod.Get, "/unknown", ip: "203.0.113.2", user: "a");
        var otherUser = await Send(HttpMethod.Get, "/unknown", ip: "203.0.113.1", user: "b");

        Assert.Equal(HttpStatusCode.TooManyRequests, sameUser.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, otherUser.StatusCode);
    }

    [Fact]
    public async Task InvalidToken_CountsTowardTheAnonymousLimit()
    {
        await UseUpLimit(ip: "203.0.113.1");

        var invalidToken = await Send(HttpMethod.Get, "/WeightLog", ip: "203.0.113.1", token: "invalid");
        var signedIn = await Send(HttpMethod.Get, "/unknown", ip: "203.0.113.1", user: "a");

        Assert.Equal(HttpStatusCode.TooManyRequests, invalidToken.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, signedIn.StatusCode);
    }

    [Theory]
    [InlineData("Microsoft.AspNetCore.Hosting.Diagnostics", false)]
    [InlineData("BodyMetrica.Api", true)]
    public void InformationLogs_AreOffForAspNetCoreOnly(string category, bool enabled)
    {
        var logger = _factory.Services.GetRequiredService<ILoggerFactory>().CreateLogger(category);

        Assert.Equal(enabled, logger.IsEnabled(LogLevel.Information));
        Assert.True(logger.IsEnabled(LogLevel.Warning));
    }

    [Fact]
    public async Task HealthCheck_IsAnonymousAndNotRateLimited()
    {
        for (var i = 0; i < AuthenticatedPermitLimit + 2; i++)
            Assert.Equal(HttpStatusCode.OK, (await Send(HttpMethod.Get, "/healthcheck")).StatusCode);
    }

    [Theory]
    [InlineData("/swagger/index.html")]
    [InlineData("/swagger/v1/swagger.json")]
    public async Task Swagger_IsAvailableOnlyInDevelopment(string path)
    {
        using var development = _factory.WithWebHostBuilder(host => host.UseEnvironment("Development"));
        using var developmentClient = development.CreateClient();

        var inProduction = await Send(HttpMethod.Get, path);
        var inDevelopment = await developmentClient.GetAsync(path, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, inProduction.StatusCode);
        Assert.Equal(HttpStatusCode.OK, inDevelopment.StatusCode);
    }

    [Theory]
    [InlineData("Weight", "a jpeg", HttpStatusCode.ServiceUnavailable)] // no AI key is set in the tests
    [InlineData("Weight", null, HttpStatusCode.BadRequest)]
    [InlineData("Height", "a jpeg", HttpStatusCode.BadRequest)]
    [InlineData(null, "a jpeg", HttpStatusCode.BadRequest)]
    [InlineData("Weight", "text", HttpStatusCode.BadRequest)]
    [InlineData("Weight", "too large", HttpStatusCode.RequestEntityTooLarge)]
    public async Task ReadingPhoto_ChecksTheForm(string? type, string? photo, HttpStatusCode expected)
    {
        var form = new MultipartFormDataContent();
        if (type != null)
            form.Add(new StringContent(type), "type");
        if (photo != null)
            form.Add(new ByteArrayContent(photo switch
            {
                "a jpeg" => [0xFF, 0xD8, 0xFF, .. new byte[200_000]],
                "too large" => [0xFF, 0xD8, 0xFF, .. new byte[5 * 1024 * 1024]],
                _ => "text"u8.ToArray()
            }), "photo", "photo.jpg");

        var response = await Send(HttpMethod.Post, "/ReadingPhoto", user: "a", content: form);

        Assert.Equal(expected, response.StatusCode);
    }

    private async Task UseUpLimit(string ip, string? user = null)
    {
        var permitLimit = user != null ? AuthenticatedPermitLimit : AnonymousPermitLimit;
        for (var i = 0; i < permitLimit; i++)
            Assert.NotEqual(HttpStatusCode.TooManyRequests,
                (await Send(HttpMethod.Get, "/unknown", ip, user)).StatusCode);
    }

    private Task<HttpResponseMessage> Send(HttpMethod method, string path, string ip = "203.0.113.1",
        string? user = null, string? body = null, string? token = null, HttpContent? content = null)
    {
        var request = new HttpRequestMessage(method, path);
        request.Headers.Add("Origin", AppOrigin);
        request.Headers.Add("X-Forwarded-For", ip);
        request.Headers.Add("X-Forwarded-Proto", "https");
        if (user != null)
            token = CreateToken(user);
        if (token != null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
            request.Content = new StringContent(body, Encoding.UTF8, "application/json");
        if (content != null)
            request.Content = content;

        return _client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    private static string CreateToken(string userId) =>
        new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = Issuer,
            Audience = "https://api.bodymetrica.com",
            Subject = new ClaimsIdentity([new Claim("sub", userId)]),
            Expires = DateTime.UtcNow.AddMinutes(5),
            SigningCredentials = new SigningCredentials(SigningKey, SecurityAlgorithms.HmacSha256)
        });

    private static IEnumerable<string> AllowedOrigin(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Access-Control-Allow-Origin", out var values) ? values : [];
}
