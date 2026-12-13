# Build context: apps/api
#   docker build -f BodyMetrica.Api/Dockerfile -t bodymetrica-api:local .
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Copy only .csproj files first so `dotnet restore` is cached as a layer.
# Add a COPY line here whenever a project is added to the solution.
COPY ["BodyMetrica.Api/BodyMetrica.Api.csproj", "BodyMetrica.Api/"]
COPY ["BodyMetrica.Core/BodyMetrica.Core.csproj", "BodyMetrica.Core/"]
COPY ["BodyMetrica.Features/BodyMetrica.Features.csproj", "BodyMetrica.Features/"]
RUN dotnet restore "./BodyMetrica.Api/BodyMetrica.Api.csproj"
COPY . .
WORKDIR "/src/BodyMetrica.Api"
RUN dotnet build "./BodyMetrica.Api.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./BodyMetrica.Api.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
LABEL org.opencontainers.image.version=$APP_VERSION
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "BodyMetrica.Api.dll"]
