using System.Globalization;
using System.Threading.RateLimiting;

namespace BodyMetrica.Api.Bootstrap;

public static class RateLimiting
{
    public static void AddRateLimiting(this WebApplicationBuilder builder)
    {
        var section = builder.Configuration.GetSection("RateLimiting");
        var permitLimit = section.GetValue("PermitLimit", 100);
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

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                RateLimitPartition.GetFixedWindowLimiter(GetPartitionKey(context), _ =>
                    new FixedWindowRateLimiterOptions { PermitLimit = permitLimit, Window = window }));
        });
    }

    // Per user when the token is valid, so people behind one IP don't share a limit.
    private static string GetPartitionKey(HttpContext context)
    {
        var userId = context.User.FindFirst("sub")?.Value;
        return userId != null ? $"user:{userId}" : $"ip:{context.Connection.RemoteIpAddress}";
    }
}
