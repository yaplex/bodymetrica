using System.Reflection;
using Autofac;
using Autofac.Extensions.DependencyInjection;
using Azure.Data.Tables;
using Azure.Identity;
using Azure.Storage.Blobs;
using BodyMetrica.Api.Controllers;
using BodyMetrica.Features.BloodPressure.AddNewBloodPressureLog;
using BodyMetrica.Features.Persistence;
using BodyMetrica.Features.ReadingPhoto;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc.Authorization;
using Microsoft.Extensions.Options;
using Serilog;

namespace BodyMetrica.Api.Bootstrap;

public static class BuilderConfiguration
{
    public static void ConfigureWebBuilder(this WebApplicationBuilder builder)
    {
        builder.Services.AddHealthChecks()
            .AddCheck<HealthCheck>("BasicHealthCheck");

        builder.Services.AddControllers();
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen();

        var assembliesToScan = new List<Assembly>
        {
            typeof(WeightLogController).Assembly,
            typeof(LogNewBloodPressureCommandValidator).Assembly,
            typeof(IRecord).Assembly
        };


        LoggingDependencies(builder);
        DatabaseDependencies(builder);
        PhotoReadingDependencies(builder);
        RegisterAutofac(builder, assembliesToScan);

        RequireAuthenticationForAllApiEndpoint(builder);
        ConfigureAuth0(builder);
        AddCorsForEndpoints(builder);
        TrustIngressForwardedHeaders(builder);
        builder.AddRateLimiting();

        AddFluentValidation(builder, assembliesToScan);

        builder.Services.AddHttpContextAccessor();
        builder.Services.AddHttpClient();
    }

    private static void AddCorsForEndpoints(WebApplicationBuilder builder)
    {
        var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

        builder.Services.AddCors(x =>
            x.AddDefaultPolicy(p =>
            {
                p.WithOrigins(allowedOrigins);
                p.AllowAnyHeader();
                p.AllowAnyMethod();
                p.SetPreflightMaxAge(TimeSpan.FromMinutes(10));
            }));
    }

    private static void TrustIngressForwardedHeaders(WebApplicationBuilder builder)
    {
        // The Container Apps ingress is the only way to reach the app and has no fixed IP, so accept
        // the headers from any proxy. The default ForwardLimit of 1 uses only the entry the ingress
        // appended, so a client can't choose its own IP by sending X-Forwarded-For.
        builder.Services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });
    }

    private static void ConfigureAuth0(WebApplicationBuilder builder)
    {
        builder.Services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        }).AddJwtBearer(options =>
        {
            options.Authority = "https://auth.bodymetrica.com";
            options.Audience = "https://api.bodymetrica.com";
            options.MapInboundClaims = false;
        });
    }

    private static void RequireAuthenticationForAllApiEndpoint(WebApplicationBuilder builder)
    {
        builder.Services.AddMvc(o =>
        {
            var policy = new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build();
            o.Filters.Add(new AuthorizeFilter(policy));
        });
    }


    private static void AddFluentValidation(WebApplicationBuilder builder, List<Assembly> assembliesToScan)
    {
        builder.Services.AddValidatorsFromAssemblies(assembliesToScan);
    }

    private static void LoggingDependencies(WebApplicationBuilder builder)
    {
        builder.Services.AddSerilog((services, configuration) =>
            configuration.ReadFrom.Configuration(builder.Configuration)
                .ReadFrom.Services(services)
                .Enrich.FromLogContext());
    }

    private static void RegisterAutofac(WebApplicationBuilder builder, List<Assembly> assembliesToScan)
    {
        builder.Host.UseServiceProviderFactory(new AutofacServiceProviderFactory());
        builder.Host.ConfigureContainer<ContainerBuilder>(containerBuilder =>
        {
            containerBuilder.RegisterModule(new MediatorAutofacModule(assembliesToScan));
            containerBuilder.RegisterModule(new ManualDependencyInjectionModule());
        });
    }

    private static void PhotoReadingDependencies(WebApplicationBuilder builder)
    {
        var section = builder.Configuration.GetSection(ReadingPhotoOptions.SectionName);
        builder.Services.Configure<ReadingPhotoOptions>(section);

        var options = section.Get<ReadingPhotoOptions>() ?? new ReadingPhotoOptions();
        builder.Services.AddSingleton<IPhotoArchive>(string.IsNullOrWhiteSpace(options.BlobServiceUri)
            ? new NoPhotoArchive()
            : new BlobPhotoArchive(new BlobServiceClient(new Uri(options.BlobServiceUri), CreateAzureCredential(builder))
                .GetBlobContainerClient(options.PhotosContainer)));

        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddHttpClient<IPhotoReader, ChatCompletionsPhotoReader>((services, http) =>
            http.Timeout = TimeSpan.FromSeconds(
                services.GetRequiredService<IOptions<ReadingPhotoOptions>>().Value.TimeoutSeconds));
    }

    private static DefaultAzureCredential CreateAzureCredential(WebApplicationBuilder builder)
    {
        // Locally, skip the Managed Identity probe (IMDS is unreachable outside Azure and it
        // retries for ~25s before falling through) and go straight to the VS / az-login session.
        return builder.Environment.IsDevelopment()
            ? new DefaultAzureCredential(new DefaultAzureCredentialOptions { ExcludeManagedIdentityCredential = true })
            : new DefaultAzureCredential();
    }

    private static void DatabaseDependencies(WebApplicationBuilder builder)
    {
        var options = builder.Configuration.GetSection(TableStorageOptions.SectionName).Get<TableStorageOptions>()
                      ?? new TableStorageOptions();
        var connectionString = builder.Configuration.GetConnectionString("BodyMetricaStorage");

        TableServiceClient serviceClient;
        if (!string.IsNullOrWhiteSpace(connectionString))
            serviceClient = new TableServiceClient(connectionString);
        else if (!string.IsNullOrWhiteSpace(options.ServiceUri))
            serviceClient = new TableServiceClient(new Uri(options.ServiceUri), CreateAzureCredential(builder));
        else
            throw new InvalidOperationException(
                "Azure Table Storage is not configured. Set 'ConnectionStrings:BodyMetricaStorage' " +
                $"or '{TableStorageOptions.SectionName}:ServiceUri'.");

        builder.Services.AddMemoryCache();
        builder.Services.AddSingleton(serviceClient);
        builder.Services.AddSingleton<IUserRepository>(
            new TableUserRepository(serviceClient.GetTableClient(options.UsersTable)));
        builder.Services.AddSingleton<IPhotoUsageRepository>(
            new TablePhotoUsageRepository(serviceClient.GetTableClient(options.UsersTable)));
        builder.Services.AddSingleton<ILogRepository<WeightLogRecord>>(
            new TableLogRepository<WeightLogRecord>(
                serviceClient.GetTableClient(options.WeightLogsTable), x => x.RecordDate));
        builder.Services.AddSingleton<ILogRepository<BloodPressureLogRecord>>(
            new TableLogRepository<BloodPressureLogRecord>(
                serviceClient.GetTableClient(options.BloodPressureLogsTable), x => x.RecordDate));
    }
}