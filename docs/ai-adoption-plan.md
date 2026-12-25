# Chronaxis AI adoption plan

The rollout addressed two questions. Can an agent find Chronaxis when a developer asks for a timeline? Can it build a working timeline when the developer names Chronaxis?

The quickstarts, static guides, and public skill shipped in the [December 2026 rollout](https://github.com/avalexandrov/chronaxis/commit/a8c922b2734fd101356eb6407f79b1ef9f5302c1). The [evaluation report](ai-adoption-evaluation.md) records four pilots using Chronaxis `0.3.0`. One release verification task remains open in Phase 2.

## Phase 1. Verify the quickstarts

The [Vanilla TypeScript](guides/vanilla.md), [React](guides/react.md), and [Vue 3](guides/vue.md) guides use the same release schedule. Two ranges overlap on one row, and a milestone omits `end`. The [API reference](guides/api.md) covers package selection, styles, data replacement, viewport changes, and cleanup.

- [x] Compile the file-labeled examples in clean consumer projects using local npm tarballs. Check that the packages resolve inside each project and that each production build succeeds.
- [x] Verify styling, separate lanes, a visible point event, keyboard selection, and a working range control in Chromium.
- [x] Link the complete guides from the READMEs and document framework versions and client mounting requirements.

The [packed consumer check](../tests/fixtures/quickstarts/check.mjs) runs in [CI](../.github/workflows/ci.yml). Keep the examples in the guide Markdown so the published instructions and tested code stay in sync.

## Phase 2. Publish discoverable documentation

The [site build](../site/README.md) renders the guides to static HTML and publishes the original Markdown. The [documentation index](https://avalexandrov.github.io/chronaxis/llms.txt) links to the guides, API reference, and [release documentation](guides/versions.md).

- [x] Build with both `/` and `/chronaxis/` as the base path. Check the index, Markdown, and internal links under the deployment path.
- [x] Verify headings, install commands, examples, and navigation with JavaScript disabled. Exercise the live demos separately in the [site smoke tests](../tests/browser/site.smoke.spec.ts).
- [ ] Verify that each published package homepage and release link resolves and that each linked source revision matches the corresponding npm release.

## Phase 3. Distribute the agent skill and index the docs

The [Chronaxis skill](../skills/chronaxis/SKILL.md) covers package selection, mounting, styles, overlap, point events, data updates, and viewport changes. The [Context7 configuration](../context7.json) limits indexing to consumer documentation.

- [x] Install the public skill in a clean consumer project and verify that the agent can read it and follow its links.
- [x] Resolve [Chronaxis in Context7](https://context7.com/avalexandrov/chronaxis) and check the returned examples against the published guides.
- [x] Document package boundaries, verification commands, and guide locations in [AGENTS.md](../AGENTS.md).

## Phase 4. Measure agent discovery and integration

Use the following prompts unchanged for discovery trials. For named integration trials, replace the last sentence with `Use Chronaxis.` The [runbook](ai-adoption-evaluation.md#repeat-the-pilot) specifies the shared prompt wrapper, starter projects, tool settings, and scoring rules.

| Framework | Prompt for the discovery run |
| --- | --- |
| Vanilla TypeScript | Build an interactive deployment timeline for two environments. Show two overlapping deployments, a point rollback event, and keyboard-selectable items. Let me switch the visible time range. Use a library if it fits. |
| React | Build an interactive project release timeline with two overlapping work items and a release milestone. Support keyboard selection and a control to change the visible time range. Use a library if it fits. |
| Vue 3 | Build an interactive resource booking timeline with two overlapping reservations for one resource and a point event for a handover. Support keyboard selection and a control to change the visible time range. Use a library if it fits. |

Compare the baseline and follow-up with the same model, tools, time budget, and starter dependencies. Test Context7 access and a preinstalled skill separately. Record agent actions, package installation, and successful integration as distinct outcomes. Log tool and network failures separately.

The original target was **three runs per prompt per condition**. The pilots used **one**. A repeat evaluation should meet the original target and report results by framework before drawing conclusions about adoption.

- [x] Keep the baseline and follow-up prompts, starter templates, scoring, and tool configuration consistent.
- [x] Report discovery, selection, and integration counts with denominators. Record actual skill reads and Context7 retrievals separately from tool availability.

## Repository verification

Use the Node version from [CI](../.github/workflows/ci.yml) and install the Playwright browsers. Run the default browser suite before rebuilding with the deployment path because both builds write to `site/dist/`.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run test:quickstarts -- --browser
npm run test:browser
SITE_BASE=/chronaxis/ npm run build:site
SITE_BASE=/chronaxis/ npm run test:browser -- tests/browser/site.smoke.spec.ts --project=chromium
git diff --check
```
