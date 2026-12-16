# bodymetrica.com: agent instructions

Marketing website for BodyMetrica, a free web app for tracking body weight and blood pressure. Alex built it for personal use and shares it for free. Built with Astro, Tailwind CSS v4 and TypeScript (strict), and deployed to Azure Static Web Apps as a static site. The app itself lives at `siteConfig.appUrl`; every "Sign in" and "Get started free" link goes there.

Colors are a placeholder violet palette (from the Astro portfolio template) until BodyMetrica has a logo.

## Development

When starting the dev server, use background mode:

```sh
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`. The dev server runs at `http://bodymetrica.localhost:4321/`.

Run `npm run build` after every change. A clean build is the minimum check: it validates image imports and TypeScript in `.astro` files.

The site lives in `apps/site/` of the BodyMetrica monorepo; the repository-wide rules in the root `CLAUDE.md` apply too. Every pull request that touches `apps/site/**` gets an Azure Static Web Apps preview environment; the workflow posts its URL as a PR comment.

### Git workflow

- Name new branches `alex/<short-kebab-name>` (e.g. `alex/about-page`). Keep all the work for one issue on one branch.
- PR titles: `<type>(<scope>): <short summary> [#issue-id]`, type `feat | fix | refactor | chore | docs | content`. Put `Closes #<number>` in the PR body to close the issue on merge.
- **Never commit, push or open a PR unless Alex asks.** Make the change, run `npm run build`, and stop with a summary of what changed. Alex reviews the working tree and commits.

## Project structure

Group files by feature: things used together live together.

```text
public/                     Files that need a fixed URL and no processing ONLY:
                            favicons, site.webmanifest, robots.txt, staticwebapp.config.json
src/
  assets/
    brand/                  icon/ (brand mark, SVG + PNG), social/ (OG image)
  components/
    layout/                 Site chrome: Header, Footer, Logo, SEO, BackToTop
    ui/                     Building blocks reused across pages (SectionHeading, ContactCta, PageHero, FeatureCard, BrushHighlight)
    home/                   Components used by the home page only (HomeHero, HeroPhone)
  config/                   Site metadata and navigation (import via '@/config')
  layouts/                  BaseLayout (every page)
  lib/                      Types and small helpers (breadcrumbs, format)
  pages/                    Routes only: compose components, no big markup
  styles/global.css         Tailwind entry and theme tokens
```

- **Component used only on page X** → `src/components/x/`. Move it to `src/components/ui/` when a second page uses it.
- **Site-wide settings** (name, URLs, navigation, social profiles) → `src/config/`. Never hardcode the app URL; use `siteConfig.appUrl`.
- **New page** (e.g. About, Contact): `src/pages/<name>.astro` with `BaseLayout` and `PageHero`, then add it to `navigation.header.main` and the footer in `src/config/navigation.ts`.

## Styles

- Theme tokens live in the `@theme static` block of `src/styles/global.css`. Use them as utilities (`bg-primary`, `text-text-muted`, `border-border`). **Never hardcode hex colors in components.**
- Reuse the class strings already in the components (type sizes, buttons, card shells, container `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`, section padding `py-16 lg:py-20`). Don't invent new font sizes, tracking, colors, radii or shadows.
- **Colors:** `primary #7611a6` (violet), `highlight #c561f6` (light violet, the BrushHighlight underline), `secondary #4c11c6` (blue-violet, secondary button text and focus outlines), `blue #2563eb` / `blue-dark #1d4ed8` (the home hero's "Get started free" button and its hover). Text is the blue-gray family (`#141925`, `#3d4663`, `#505d84`); the footer is deep violet `#1c0056`. The brand mark's gradient stops are also tokens (`violet-light`, `violet`, `violet-deep`).
- **Font:** Rubik Variable for everything (`@fontsource-variable/rubik`, self-hosted).
- **No dark mode.**
- Buttons are rounded rectangles (`rounded-btn` 10px, `rounded-btn-sm` 8px), never pills. At most one Primary button per section.
- Sections alternate white and soft violet (`bg-surface`); never two `bg-surface` sections in a row. Cards on `bg-surface` are white.
- Shadows are tinted with the text color: `rgb(20_25_37/…)`.

## Logos and images

- There is no logo yet. `src/components/layout/Logo.astro` draws a placeholder (gradient tile + "BodyMetrica" wordmark) for the Header and Footer. When the real logo arrives, put the files in `src/assets/brand/logo/`, use them in `Logo.astro`, and regenerate the favicons in `public/`, the PNG mark used by `SEO.astro` and the OG image.
- Import images from `src/assets/` and render them with `<Image>` from `astro:assets`, never a raw `<img src="/path">` to `public/`. SVG logos may use `<img src={logo.src}>`.
- Always write meaningful `alt` text; `alt=""` only for decorative images. File names are kebab-case and descriptive.
- App screenshots must not show real health data: use sample readings only.

## Components and imports

- Start each component with a doc comment: `Name - what it is`, plus `@example` if its usage isn't obvious.
- Type props with `interface Props` and JSDoc each non-obvious prop. Keep section components presentational.
- Icons: `astro-icon` with the Lucide set (`<Icon name="lucide:..." />`). Decorative icons get `aria-hidden="true"`.
- Use the `@/` alias everywhere. Same-folder `./` imports are fine.

## SEO

`BaseLayout` renders `SEO.astro` on every page: title (`<title> | BodyMetrica`), description, robots, canonical URL, Open Graph and Twitter tags, and JSON-LD (WebSite, Organization, SoftwareApplication with a free offer, BreadcrumbList, and Article for `type="article"`).

- Every page passes a `title` and a `description` of about 140-160 characters, written as a complete sentence.
- One h1 per page.
- The default social image is `src/assets/brand/social/og-image-1200x630.png`; pass `image` for a page-specific one.
- A new `noindex` page must also be excluded in the `sitemap()` `filter` in `astro.config.mjs`.
- Add social profiles to `siteConfig.social` as they are created; they feed `sameAs` and `twitter:site`.

## Routing and deployment

- Page URLs end with a slash (`build.format: 'directory'`). Write internal links as `/path/`.
- `public/staticwebapp.config.json`: `"trailingSlash": "auto"` (not `always`, which would redirect files too), the 404 page via `responseOverrides`, and a one-year immutable cache for the hashed `/_astro/*` files.
- Never rename or move a URL without a 301 redirect in `staticwebapp.config.json` (not Astro's `redirects`, which builds meta-refresh pages).
- Deploys run from `.github/workflows/azure-static-web-apps-orange-flower-0c02a7c0f.yml` (repository root; keep that exact filename) and are authorized with GitHub OIDC (deployment authorization policy **GitHub**). Keep `id-token: write` and `github_id_token` in both jobs: Azure expects the GitHub token. Setup is in `README.md`.

## Copy

- Straight quotes and apostrophes (`'` and `"`), never curly ones.
- Only the regular hyphen (`-`), never an em dash or en dash.
- Plain, direct sentences. No hype words ("seamless", "robust", "leverage", "cutting-edge", "unlock", "empower"). Use facts about the app instead of adjectives.
- Don't state features or claims about the app (charts, exports, reminders, privacy guarantees, medical claims) that Alex hasn't confirmed. BodyMetrica is a tracker, not medical advice.

## Documentation

Full documentation: <https://docs.astro.build>

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Images](https://docs.astro.build/en/guides/images/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
