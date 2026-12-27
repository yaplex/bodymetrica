# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BodyMetrica tracks body measurements (weight, blood pressure) and is built on Azure with:

- **Backend:** .NET ASP.NET Core API (`apps/api/`)
- **Frontend:** Angular SPA (`apps/ui/`)
- **Marketing site:** Astro static site for `bodymetrica.com` (`apps/site/`; its own rules are in `apps/site/AGENTS.md`)
- **Database:** Azure Table Storage
- **Auth:** Auth0 (`auth.bodymetrica.com`, audience `https://api.bodymetrica.com`)

## Azure Access Policy

Claude must not create, update, or delete any Azure resource, in any resource group or subscription, via any means (`az` CLI, ARM/Bicep, REST, portal automation, etc.). Read-only access only — `show`, `list`, `get`, log/metric queries, and similar are fine. This applies regardless of how the task is framed (e.g. "deploy this and test it in Azure") — surface the exact commands/steps for the user to run themselves instead of running them.

## Commands

### Backend (`apps/api/`)

```bash
dotnet restore
dotnet build
dotnet run --project BodyMetrica.Api                  # API on https://localhost:7055
dotnet test
dotnet test --filter "FullyQualifiedName~MethodName"  # single test
```

### Frontend (`apps/ui/`)

```bash
npm install
npm start                 # dev server on http://bodymetrica.localhost:4220/
npm run build             # development configuration (the angular.json default)
npm run build:prod        # production configuration (environment.prod.ts) — what CI builds and deploys
npm test                  # Vitest in jsdom, single run (no browser), as in CI
npm run test:watch        # re-runs on changes, with coverage
```

### Marketing site (`apps/site/`)

```bash
npm install
npm run dev               # dev server on http://bodymetrica.localhost:4321/
npm run build             # static build to dist/
```

## Architecture

### Backend Layer Structure

```text
BodyMetrica.Core/       # Shared packages and building blocks
BodyMetrica.Features/   # Feature slices (Weight, BloodPressure, User), persistence (Table Storage)
BodyMetrica.Api/        # Controllers, DI wiring (Bootstrap/), Program.cs
BodyMetrica.UnitTests/  # xUnit + Moq tests
```

**Flow:** Controller → MediatR Command/Query Handler → repository (`IUserRepository`, `ILogRepository<T>`) → Azure Table Storage

### API Routing

Controllers use `[Route("[controller]")]` — **no `/api/` prefix**. The Container App serves the API directly at `https://api.bodymetrica.com` (custom domain with a managed certificate); there is no gateway in front of it.

- App routes: `/WeightLog`, `/BloodPressureLog`, `/UserProfile`, `/ReadingPhoto` — public URLs: `https://api.bodymetrica.com/WeightLog` etc.
- `GET /healthcheck` is anonymous; every other endpoint requires an Auth0 JWT.
- Rate limiting is in the app (`Bootstrap/RateLimiting.cs`, settings in `RateLimiting`): a fixed 60-second window, 100 requests per Auth0 user (`AuthenticatedPermitLimit`), or 20 per client IP without a valid token (`AnonymousPermitLimit`); over the limit returns 429 with `Retry-After`. Counters are in memory, so each replica counts separately. `/healthcheck` is exempt.
- CORS is handled by the app: allowed origins are in `Cors:AllowedOrigins` (`https://app.bodymetrica.com` in `appsettings.json`, the local UI in `appsettings.Development.json`). A new origin must be added there.

### Environment / Configuration

Frontend config (`config` export):

- Dev: `apps/ui/src/environments/environment.ts` — `apiUri` `https://localhost:7055`, `appVersion` `dev`
- Prod: `apps/ui/src/environments/environment.prod.ts` (swapped in by the `production` build configuration) — `apiUri` `https://api.bodymetrica.com`; `appVersion` is the literal token `__APP_VERSION__`, replaced by the deploy workflow with `yyyy.MM.dd-<sha7>` (the workflow fails if the token is missing — don't remove or rename it).

Table Storage is configured with `ConnectionStrings:BodyMetricaStorage` (local dev, via .NET User Secrets) or `TableStorage:ServiceUri` + `DefaultAzureCredential` (managed identity in Azure; in Development the managed-identity probe is skipped, so the VS / `az login` session is used). The storage addresses (`TableStorage:ServiceUri`, `ReadingPhoto:BlobServiceUri`) are in `appsettings.json`, because they are not secrets. They point to the live storage account, so a local run without its own connection string uses live data. Never put secrets in `appsettings*.json`.

### Reading photos (AI)

`POST /ReadingPhoto` sends a photo of a monitor or scale to an AI service and returns the numbers; it never saves them as a reading. Never log the photo, the AI's answer or the numbers.

- Photos are kept with the AI's answers, to check and improve accuracy: container `reading-photos` in the account set by `ReadingPhoto:BlobServiceUri` (`BlobPhotoArchive`; not kept when empty). They don't say which user sent them. The path starts with the status (`recognized/`, `partial/`, `unrecognized/` or `failed/`), so photos to check by hand are easy to find; `recognized` doesn't mean that the numbers are right.
- Each photo takes four AI calls (`PhotoReader.cs`): read the whole photo, find the display, then read it twice zoomed in. Only numbers that two of the three reads agree on are returned, because every model tested sometimes drops a digit.
- Settings are in `ReadingPhoto` (`appsettings.json`). `ReadingPhoto:Provider` selects the entry in `ReadingPhoto:Providers` to use: `DigitalOcean` (default) or `OpenRouter`. Both use the same OpenAI-compatible request, so another provider needs only a new entry.
- Switch for one local run: `dotnet run --project BodyMetrica.Api -- --ReadingPhoto:Provider=OpenRouter`. In Azure: the `ReadingPhoto__Provider` environment variable.
- API keys: `ReadingPhoto:Providers:<name>:ApiKey`, from .NET User Secrets locally and a Container App secret in Azure. Without a key the endpoint returns 503, and the rest of the app works as usual.
- `DailyLimitPerUser` photos per user per UTC day, counted in the `Users` table (RowKey `photo-usage`). Over the limit returns 429 with the title `DailyPhotoLimit`, which the UI uses to tell it from the general rate limit.

### Deployment

- **UI:** `.github/workflows/azure-static-web-apps-ashy-rock-00da9a20f.yml` — **keep this exact filename** (SWA's GitHub OIDC deploy auth identifies the app by it; a rename fails with "Could not determine the Static Web App"). On push to `main` touching `apps/ui/**`, runs `npm ci` and `npm run build:prod` on Node 24 (the same setup as CI; the SWA action only uploads, because its own Node version may not suit Angular) and deploys `dist/bodymetrica-angular-ui/browser` to Azure Static Web Apps (`app-bodymetrica-com`, custom domain `app.bodymetrica.com`). No PR preview environments.
- **API:** `.github/workflows/api-docker-build-push2acr.yml` — on push to `main` touching `apps/api/**`, builds the Docker image, pushes it to ACR, and deploys it to Container App `bodymetrica-api`.
- **Site:** `.github/workflows/azure-static-web-apps-orange-flower-0c02a7c0f.yml` — **keep this exact filename** (same SWA OIDC reason). On push to `main` touching `apps/site/**`, builds `apps/site` and deploys `dist/` to Static Web App `bodymetrica-com` (resource group `rg-web-prod`, custom domains `bodymetrica.com`, `www.bodymetrica.com`; DNS on Cloudflare). PRs touching `apps/site/**` get a preview environment, whose URL is posted as a PR comment and removed when the PR closes. Dependabot PRs get no secrets, so they get a build check in the same workflow instead of a preview.
- **Each app builds independently.** Every deploy workflow is path-filtered to its own app folder (plus its own workflow file), so a change to one app never deploys another, and a site-only change never runs the API or UI builds. Keep it that way when adding or editing workflows.
- `.github/workflows/ci.yml` runs on pull requests only (not on push to `main`), and only when `apps/api/**`, `apps/ui/**` or `ci.yml` changes: the `api` job builds and tests the API, and the `ui` job runs `npm ci`, `npm run build:prod` and `npm test`. `pr-title-lint.yml` runs on every PR.
- `apps/ui/public/staticwebapp.config.json` sets the SWA `navigationFallback` to `/index.html`, so Angular routes such as `/weight` don't 404 on refresh. Keep it when touching `public/`.
- Azure resources live in resource group `rg-bodymetrica`, except the site's Static Web App `bodymetrica-com`, which is in `rg-web-prod`.

## Issue Title Format

GitHub issue titles use the same format as PR titles, without the issue id:

```text
<type>(<scope>): <short summary>
```

- types: `feat | fix | refactor | chore | docs | test`
- scope: any lowercase word (letters, digits, hyphens) — e.g. `api`, `ui`, `weight`, `infra`
- e.g. `feat(infra): deploy API to Azure Container Apps`
- e.g. `fix(weight): chart shows wrong units`
- Do **not** use `[feature]` / `[bug]` style prefixes.
- Add the area label `backend` (`apps/api/`) or `frontend` (`apps/ui/`) plus a type label (`feature`, `bug`, `refactor`, `chore`, ...).

## Branch Naming

Don't switch, create or check out branches unless the user asks or confirms it first. If the user asks for a side change (for example editing this CLAUDE.md) while work is in progress on a branch, make it on the current branch. Don't stash, commit or move to another branch to do it.

Branches use this format:

```text
alex/{issue-id}-description
```

- e.g. `alex/27-upgrade-to-dotnet11`

## PR Title Format

CI fails the build if a PR title doesn't match:

```text
<type>(<scope>): <short summary> [issue-id]
```

- types: `feat | fix | refactor | chore | docs | test`
- scope: any lowercase word (letters, digits, hyphens) — e.g. `api`, `ui`, `infra`
- `[issue-id]` is optional — the GitHub issue number, written as `#<number>` (GitHub's `Closes #<number>` closing syntax only recognizes this form)
- e.g. `feat(infra): deploy API to Azure Container Apps [#2]`
- e.g. `fix(ui): weight chart axis labels`

Enforced by `.github/workflows/pr-title-lint.yml` (`.github/scripts/pr-title-lint.mjs`). This is a CI-only check — Claude does not need to validate or fix titles before creating a PR; let CI catch it.
