# Chronaxis site

Live site: https://avalexandrov.github.io/chronaxis/

A small static Vite multipage site. The homepage and four use-case pages use only the public `@chronaxis/browser` API. The Vanilla, React, Vue, Angular, Svelte, and Solid live demos are the existing apps in `examples/`; the build copies their output into `site/dist/try/`.

## Build

Use Node 24 for repository tooling, matching the CI and Pages workflows. Run these commands from the repository root.

```sh
npm ci
npm run build:site
```

The GitHub Pages workflow at `.github/workflows/pages.yml` builds and deploys on pushes to `main`, or when run manually. It publishes the contents of `site/dist/`. No server rendering or rewrite rule is needed; each route has its own `index.html`. For a repository subpath such as GitHub Pages:

```sh
SITE_BASE=/chronaxis/ npm run build:site
```

The base path must begin and end with `/`. The copied framework demos use relative asset paths. Keep the site build in the root CI build; the browser suite starts a preview server on port 4176.

## Guides and release documentation

Edit [the source Markdown](../docs/guides/) to change the guides. Vite renders it to static HTML and publishes the original Markdown as `guide/<name>.md`. The site generates `llms.txt` with relative links to the quickstarts, API reference, and release documentation.

The quickstarts use Markdown fences labeled `file=...` for the consumer files. The check extracts those files into clean temporary projects and installs local npm tarballs. Build the packages first and install the Chromium Playwright browser to verify the examples interactively.

```sh
npm run build:packages
npm run test:quickstarts -- --browser
npm run test:quickstarts -- --browser --svelte-min
npm run test:quickstarts -- --browser --solid-min
npm run test:angular-compat
SITE_BASE=/chronaxis/ npm run build:site
SITE_BASE=/chronaxis/ npm run test:browser -- tests/browser/site.smoke.spec.ts --project=chromium
```

On each coordinated release, update [the release documentation](../docs/guides/versions.md) with the public npm versions and their source commits. Use `npm view @chronaxis/browser@<version> gitHead` or the matching package command to verify each commit. Confirm that the published package homepage, guide Markdown, and `llms.txt` resolve after GitHub Pages deploys.

The performance page summarizes [the performance benchmark](../docs/performance-phase-6.md).
