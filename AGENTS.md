# Working on Chronaxis

- `packages/core` owns DOM-free time and layout logic. `packages/browser` owns rendering and interaction. React and Vue adapt the browser instance.
- Put consumer examples in `docs/guides/`. Site builds render those Markdown files, and `npm run test:quickstarts` compiles their file-labeled code blocks against packed packages. Keep package READMEs and examples aligned with the public exports and peer ranges.
- Run `npm test` and `npm run typecheck` for package changes. Run `npm run build` before `npm run test:browser`. After building the packages, run `npm run test:quickstarts -- --browser` when changing public declarations, exports, or quickstarts.
- For site changes, also build with `SITE_BASE=/chronaxis/ npm run build:site` and run the site smoke tests with the same base. [Site build and verification](site/README.md)
