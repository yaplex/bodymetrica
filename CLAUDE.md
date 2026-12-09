# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BodyMetrica tracks body measurements (weight, blood pressure) and is built on Azure with:

- **Backend:** .NET ASP.NET Core API (`apps/api/`)
- **Frontend:** Angular SPA (`apps/ui/`)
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
npm run build
npm test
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

Controllers use `[Route("[controller]")]` — **no `/api/` prefix**. In production, traffic routes through Azure API Management (APIM), which adds the `/bodymetrica` path segment at the infrastructure level.

- `/WeightLog`, `/BloodPressureLog`, `/UserProfile` — not `/api/WeightLog` etc.
- `GET /healthcheck` is anonymous; every other endpoint requires an Auth0 JWT.

### Environment / Configuration

Frontend base URL (`apiUri`):

- Dev: `https://localhost:7055` (`apps/ui/src/environments/environment.ts`)
- Prod: `apps/ui/src/environments/environment.prod.ts` (swapped in by the `production` build configuration)

Table Storage is configured with `ConnectionStrings:BodyMetricaStorage` (local dev, via .NET User Secrets) or `TableStorage:ServiceUri` + managed identity (Azure). Never put secrets in `appsettings*.json`.

## Issue Title Format

GitHub issue titles use the same format as PR titles, without the issue id:

```text
<type>(<scope>): <short summary>
```

- types: `feat | fix | refactor | chore | docs | test`
- scope: any lowercase word (letters, digits, hyphens) — e.g. `api`, `ui`, `weight`, `infra`
- e.g. `feat(infra): deploy API to Azure Container Apps behind APIM`
- e.g. `fix(weight): chart shows wrong units`
- Do **not** use `[feature]` / `[bug]` style prefixes.
- Add the area label `backend` (`apps/api/`) or `frontend` (`apps/ui/`) plus a type label (`enhancement`, `bug`, `refactor`, `chore`, ...).

## Branch Naming

Branches use this format:

```text
alex/bodymetrica-{issue-id}-description
```

- e.g. `alex/bodymetrica-2-deploy-api-to-aca`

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
