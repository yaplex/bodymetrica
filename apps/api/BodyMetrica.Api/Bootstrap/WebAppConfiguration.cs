using BodyMetrica.Api.Controllers;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;

namespace BodyMetrica.Api.Bootstrap;

public static class WebAppConfiguration
{
    public static void ConfigureWebApp(this WebApplication app )
    {
        app.UseForwardedHeaders();

        app.MapHealthChecks("/healthcheck", new HealthCheckOptions()
        {
            ResponseWriter = HealthCheck.WriteResponse
        }).DisableRateLimiting();

        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }

        app.UseCors();
        app.UseHttpsRedirection();

        // After CORS, so the browser can read a 429; after authentication, so limits are per user.
        app.UseAuthentication();
        app.UseRateLimiter();
        app.UseAuthorization();

        app.MapControllers();
    }
}
