using System.Globalization;
using System.Threading.RateLimiting;

namespace BodyMetrica.Api.Bootstrap;

public static class RateLimiting
{
    public static void AddRateLimiting(this WebApplicationBuilder builder)
    {
        var section = builder.Configuration.GetSection("RateLimiting");
        var authenticatedPermitLimit = section.GetValue("AuthenticatedPermitLimit", 100);
        var anonymousPermitLimit = section.GetValue("AnonymousPermitLimit", 20);
        var window = TimeSpan.FromSeconds(section.GetValue("WindowSeconds", 60));

        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                    context.HttpContext.Response.Headers.RetryAfter =
                        Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
                return ValueTask.CompletedTask;
            };

            // Per user when the token is valid, so people behind one IP don't share a limit.
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
            {
                var userId = context.User.FindFirst("sub")?.Value;
                return userId != null
                    ? CreatePartition($"user:{userId}", authenticatedPermitLimit, window)
                    : CreatePartition($"ip:{context.Connection.RemoteIpAddress}", anonymousPermitLimit, window);
            });
        });
    }

    private static RateLimitPartition<string> CreatePartition(string key, int permitLimit, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ =>
            new FixedWindowRateLimiterOptions { PermitLimit = permitLimit, Window = window });
}
