# BodyMetrica: free weight and blood pressure tracker

Marketing website for [bodymetrica.com](https://bodymetrica.com). The app itself lives at `https://app.bodymetrica.com/`.

Built with Astro, Tailwind CSS v4 and TypeScript, deployed to Azure Static Web Apps.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                                          |
| :------------------------ | :-------------------------------------------------------------- |
| `npm install`             | Installs dependencies                                           |
| `npm run dev`             | Starts local dev server at `http://bodymetrica.localhost:4321/` |
| `npm run build`           | Build your production site to `./dist/`                         |
| `npm run preview`         | Preview your build locally, before deploying                    |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check`                |
| `npm run astro -- --help` | Get help using the Astro CLI                                    |

## Deployment

The site lives in `apps/site/` of the BodyMetrica monorepo. `.github/workflows/azure-static-web-apps-orange-flower-0c02a7c0f.yml` (at the repository root) builds the site and deploys `dist/` to the Static Web App `bodymetrica-com` (resource group `rg-web-prod`) on every push to `main` that touches `apps/site/**`. API and UI changes never trigger it, and site changes never trigger the API or UI workflows. Every pull request to `main` that touches `apps/site/**` gets its own preview environment: the workflow posts the preview URL as one PR comment, updates it on each push, and deletes the environment when the PR closes. Dependabot PRs only get a build check, not a preview.

Deployments are authorized with GitHub OIDC. The Static Web App's deployment authorization policy is **GitHub**, so Azure accepts a deploy only from a GitHub Actions run in this repository. Both jobs need `permissions: id-token: write` and pass the token to the deploy action as `github_id_token`. The workflow also sends the deployment token from the secret `AZURE_STATIC_WEB_APPS_API_TOKEN_ORANGE_FLOWER_0C02A7C0F`, which Azure added when it linked the repository.

To connect it to a new Static Web App:

1. Create the Static Web App in Azure with **Deployment source: GitHub**, this repository and branch `main`. Azure commits a new workflow file and adds a token secret, both named after the app's generated hostname.
2. Copy the changes from the current workflow into the new file (`permissions`, the "Get Id Token" step, `github_id_token` and the PR comment step), delete the old workflow file, and merge.
3. In the Static Web App, set **Settings → Configuration → Deployment configuration → Deployment authorization policy** to **GitHub**. This needs Contributor access: with the Reader role the setting is read-only.
4. Add the custom domain `bodymetrica.com` in the Static Web App.
