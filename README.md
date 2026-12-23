# BodyMetrica

A free web app for tracking body weight and blood pressure, built and run end to end on Azure.

- **App:** [app.bodymetrica.com](https://app.bodymetrica.com)
- **Website:** [bodymetrica.com](https://bodymetrica.com)

[![API deploy](https://github.com/yaplex/bodymetrica/actions/workflows/api-docker-build-push2acr.yml/badge.svg)](https://github.com/yaplex/bodymetrica/actions/workflows/api-docker-build-push2acr.yml)
[![UI deploy](https://github.com/yaplex/bodymetrica/actions/workflows/azure-static-web-apps-ashy-rock-00da9a20f.yml/badge.svg)](https://github.com/yaplex/bodymetrica/actions/workflows/azure-static-web-apps-ashy-rock-00da9a20f.yml)
[![Site deploy](https://github.com/yaplex/bodymetrica/actions/workflows/azure-static-web-apps-orange-flower-0c02a7c0f.yml/badge.svg)](https://github.com/yaplex/bodymetrica/actions/workflows/azure-static-web-apps-orange-flower-0c02a7c0f.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<p>
  <img src="docs/images/overview.png" width="73%" alt="Overview page on a computer, with weight and blood pressure charts (sample data)">
  <img src="docs/images/overview-mobile.png" width="24.5%" alt="Overview page on a phone (sample data)">
</p>

## What it does

Users sign in, log weight and blood pressure readings, and review their history over time. Weight can be shown in either unit system, set per user.

## Tech stack

| Area | Technology |
| :--- | :--- |
| API | .NET 11, ASP.NET Core, MediatR (CQRS), FluentValidation, FluentResults, Autofac, Serilog |
| Frontend | Angular 22, Tailwind CSS v4, TypeScript |
| Website | Astro, Tailwind CSS v4, TypeScript (strict) |
| Data | Azure Table Storage, reached through managed identity (no stored keys) |
| Auth | Auth0 (OIDC / JWT bearer tokens) |
| Hosting | Azure Container Apps (API), Azure API Management (gateway), Azure Static Web Apps (UI and website), Azure Container Registry |
| CI/CD | GitHub Actions, deploying with GitHub OIDC federated credentials |
| Tests | xUnit v3, Moq, AutoFixture, Vitest |

## Architecture

```text
Browser
  ├── bodymetrica.com ───────── Static Web App (Astro site)
  └── app.bodymetrica.com ───── Static Web App (Angular SPA)
            │  Auth0 JWT
            ▼
     Azure API Management  (/api, CORS policy)
            │
            ▼
     Azure Container App  (ASP.NET Core API, Docker image from ACR)
            │  managed identity
            ▼
     Azure Table Storage
```

The API is organized as vertical feature slices. Each use case (for example `AddNewWeightLog` or `GetRecentWeightLogs`) has its own command or query, validator and handler:

```text
Controller → MediatR command/query → handler → repository → Azure Table Storage
```

```text
apps/
  api/    ASP.NET Core API
    BodyMetrica.Api/         Controllers, DI wiring, Program.cs, Dockerfile
    BodyMetrica.Features/    Feature slices (Weight, BloodPressure, User) and persistence
    BodyMetrica.Core/        Shared building blocks
    BodyMetrica.UnitTests/   xUnit tests
  ui/     Angular single-page app
  site/   Astro marketing website
```

## Engineering notes

- **No secrets in code or config.** In Azure, the API reaches storage with a managed identity, and deployments authenticate with GitHub OIDC instead of stored credentials. Local development uses .NET User Secrets.
- **Independent deploys.** Each app has its own workflow, filtered to its own folder, so a change to one app never redeploys another.
- **Checks on every pull request.** CI builds and tests the API and the UI, and a lint step enforces Conventional Commit style PR titles.
- **Versioned builds.** The deployed UI shows a build version (`yyyy.MM.dd-<commit>`) that the deploy workflow stamps in.

## Running locally

Prerequisites: .NET 11 SDK and Node.js 24.15 or later (not 25). For storage, use either an Azure Storage account or the [Azurite](https://learn.microsoft.com/azure/storage/common/storage-use-azurite) emulator.

**API** (`https://localhost:7055`):

```bash
cd apps/api
dotnet user-secrets set "ConnectionStrings:BodyMetricaStorage" "<connection string>" --project BodyMetrica.Api
dotnet run --project BodyMetrica.Api
dotnet test
```

**Frontend** (`http://bodymetrica.localhost:4220`):

```bash
cd apps/ui
npm install
npm start
```

**Website** (`http://bodymetrica.localhost:4321`):

```bash
cd apps/site
npm install
npm run dev
```

The frontend signs in through Auth0, so a local run needs an Auth0 application and API whose settings match `apps/ui/src/environments/environment.ts`.

## License

[MIT](LICENSE) © Alex Shapovalov
