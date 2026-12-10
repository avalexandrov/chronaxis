# Chronaxis AI adoption plan

Make Chronaxis easy to find when a developer asks for an interactive timeline, and easy to integrate correctly once an agent chooses it. Use the existing Browser, React, Vue, and Core APIs and the current GitHub Pages build. The first implementation PR should deliver the tested quickstarts and static guides. Follow it with the consumer skill, documentation indexing, and a before-and-after evaluation.

The local implementation includes the quickstarts, static guides, package metadata, and skill. The six-trial public baseline is recorded in the [evaluation runbook](ai-adoption-evaluation.md). Public skill lookup, Context7 registration and retrieval, and the follow-up evaluation depend on rollout.

The Skills CLI found and installed the local skill in a clean Codex consumer. The public Context7 search returned `no_libraries_found` for Chronaxis on December 10, 2026. [Context7 search API](https://context7.com/docs/api-guide)

## Execution order

1. Define the evaluation prompts and scoring in [Phase 4](#phase-4-measure-agent-discovery-and-integration). Capture the baseline against the public project before changing its discoverable surfaces.
2. Deliver [Phase 1](#phase-1-verify-the-quickstarts) and [Phase 2](#phase-2-publish-discoverable-documentation) together. The static guides and Markdown must use the same examples verified in CI.
3. Implement and verify [Phase 3](#phase-3-distribute-the-agent-skill-and-index-the-docs). The skill and Context7 should point to the verified consumer docs.
4. Repeat the Phase 4 evaluation after the public docs and discovery channels are available. Record results with the exact version, commit, and documentation URLs used.

## Phase 1. Verify the quickstarts

The root README describes `TimelineItem.end` as required, while the public type and runtime treat an omitted `end` as a point event. The React quickstart also assumes undeclared data and types. Use the public declarations and executable examples as the reference for correcting both. [Root README](../README.md#data-model) · [React README](../packages/react/README.md) · [Public types](../packages/core/src/types.ts) · [Time normalization](../packages/core/src/time.ts)

### Implementation

- Author complete Vanilla TypeScript, React, and Vue 3 quickstarts in `docs/guides/`. Use file-labeled code fences for the application files and extract those exact files into minimal consumer fixtures under `tests/fixtures/quickstarts/`. Keep tooling configuration in the fixtures. Show the real mount target and the required imports, including the stylesheet for framework adapters. Update the root and package READMEs to link to the complete guides and correct `end?: TimeInput`.
- Use a small, deterministic dataset with a labeled row, two overlapping ranges in that row, one point event with no `end`, and explicitly zoned timestamps. Show `overlap: { mode: 'stack' }`, a visible host, an accessible name, a selection callback, and one control that calls `setRange()` after mount. Explain `range` for the browser API, `initialRange` for the adapters, and when vanilla consumers call `destroy()`.
- Add a short reference for choosing `@chronaxis/core`, `@chronaxis/browser`, `@chronaxis/react`, or `@chronaxis/vue`. Cover browser mounting and the CSS-free `@chronaxis/browser/runtime` export, event payloads, the React ref and Vue exposed instance, and the difference between updating data and changing the viewport. Include fixes for unknown `rowId` values, same-row overlaps, and Vue updates that need new array references. Use the published exports and package peer ranges as the reference. [Browser exports](../packages/browser/package.json) · [Browser instance API](../packages/browser/src/types.ts) · [Vue lifecycle](../packages/vue/README.md#reactivity-and-lifecycle)
- Add an npm script for the external-consumer check and run it in [CI](../.github/workflows/ci.yml) after the packages build. Pack all four workspaces with `npm pack --json` into a temporary directory. Install the relevant tarballs together in each consumer outside the workspace so exact internal dependencies resolve locally. Use `tsc --noEmit` for Vanilla and React, `vue-tsc --noEmit` for Vue, and a Vite production build for each. Verify that installed packages resolve inside the temporary consumer and that the browser stylesheet export builds. Adapt the existing [packed artifact procedure](release-procedure-0.2.0.md#2-verify-real-packed-artifacts-externally) to include Vue. [npm pack reference](https://docs.npmjs.com/cli/v11/commands/npm-pack/)

### Acceptance checks

- [x] Each guide builds from its displayed files in a clean consumer with its own tooling configuration and actual tarballs.
- [x] A Chromium smoke test against the built quickstarts confirms two distinct lanes, the visible point event, keyboard activation, and a working viewport control. [Packed quickstart check](../tests/fixtures/quickstarts/check.mjs)
- [x] The root and package READMEs link to the matching full guide, and the guide states the minimum framework peer version and client-side mounting requirements.

## Phase 2. Publish discoverable documentation

The current guide routes ship an empty root element and render the instructions in JavaScript. Put the installation commands, examples, and links in the initial response so a fetch of the HTML contains the same information as the rendered guide. [Guide HTML](../site/guide/react/index.html) · [Site rendering](../site/src/main.ts) · [Site build](../site/README.md)

### Implementation

- Render the canonical guide Markdown to static HTML during the Vite site build and publish the Markdown alongside it. Keep the existing `guide/vanilla/`, `guide/react/`, and `guide/vue/` URLs and the live `try/` demos. Publish a stable URL for the Core and shared API reference. Link to the Markdown from its HTML counterpart and keep the guide navigation usable without JavaScript.
- Publish `site/dist/llms.txt` at `/chronaxis/llms.txt`. Use a short Markdown index with links to the three guides, the Core and shared API reference, and version-specific docs. Resolve links correctly for both `/` and `/chronaxis/`. Surface the index from the site and root README. [llms.txt format](https://llmstxt.org/)
- Use GitHub commit URLs resolved from release tags as the initial version archive. Check the registry and release tags to identify the versions available to consumers. Link each version to the guides or package READMEs present at that commit. Label main-branch material as development when it documents unreleased behavior. Add the doc-link check to the next coordinated release. [Release procedure](release-procedure-0.2.0.md)
- Point each npm `homepage` to its relevant published guide or Core reference. Use task vocabulary in guide or example titles and package descriptions where it matches shipped behavior. Start with deployment timelines, resource booking schedules, and project release timelines. Keep package names and repository directories accurate. [Package metadata](../packages/browser/package.json) · [Existing example datasets](../site/src/data.ts)

### Acceptance checks

- [x] A production build succeeds with the default base and with `SITE_BASE=/chronaxis/`. HTTP checks verify the index, Markdown content, and internal links under the production base path.
- [x] A Playwright test with JavaScript disabled finds a visible heading, install command, code example, and navigation in every framework guide. The normal browser suite still exercises the live demos. [Site smoke tests](../tests/browser/site.smoke.spec.ts)
- [ ] Package homepage targets and release references resolve. Each version link points to the exact source commit for the corresponding npm release.

## Phase 3. Distribute the agent skill and index the docs

### Implementation

- Add `skills/chronaxis/SKILL.md` with `name: chronaxis` and a description that matches real integration tasks, including release planning, deployment history, and resource booking. Teach package selection, mount and stylesheet setup, overlap stacking, point events, data updates, and viewport changes. Use the verified guides as the source for examples and match the reference to the version installed in the consumer. [Agent Skills specification](https://agentskills.io/specification)
- Verify discovery from the local checkout with the Skills CLI on a supported Node version. Once the source is public, verify `npx skills add avalexandrov/chronaxis --list` and document `npx skills add avalexandrov/chronaxis --skill chronaxis` after it succeeds in a fresh project. Check that the installed skill activates for a timeline integration task. [Skills CLI](https://www.skills.sh/docs/cli) · [CLI options](https://github.com/vercel-labs/skills)
- Look up Chronaxis in Context7 and reuse an existing entry if available. The [Context7 configuration](../context7.json) indexes consumer guides and public package documentation. The version guide links to the root changelog. Submit the public repository or refresh its entry with maintainer authorization. Record the resolved library ID and verify the returned examples. [Context7 library indexing](https://context7.com/docs/adding-libraries) · [Context7 owner configuration](https://context7.com/docs/library-owners)
- Add a root `AGENTS.md` for agents working inside Chronaxis. Keep it short and point to package boundaries, the package and site checks, and the location of the quickstarts. [GitHub repository instructions](https://docs.github.com/en/copilot/concepts/prompting-and-context/custom-instructions)

### Acceptance checks

- [ ] A fresh consumer can install and invoke the public skill. The skill links work outside the Chronaxis repository.
- [ ] A Context7 lookup finds Chronaxis by name, and a guide query returns the correct `overlap`, point-event, and viewport examples for the documented version. The sampled results stay within the configured consumer docs.
- [x] A contributor can find the repository commands and documentation entry points in `AGENTS.md`.

## Phase 4. Measure agent discovery and integration

Use the same tasks before and after the rollout. Run each in a fresh project and session with a fixed agent and model, matching tools and network access, and a fixed time or tool-call budget. Start with three runs per prompt per condition and record counts with denominators. Capture the baseline before publishing the new docs. Record registry, search, or index failures as separate outcomes.

| Framework | Prompt for the discovery run |
| --- | --- |
| Vanilla TypeScript | Build an interactive deployment timeline for two environments. Show two overlapping deployments, a point rollback event, and keyboard-selectable items. Let me switch the visible time range. Use a library if it fits. |
| React | Build an interactive project release timeline with two overlapping work items and a release milestone. Support keyboard selection and a control to change the visible time range. Use a library if it fits. |
| Vue 3 | Build an interactive resource booking timeline with two overlapping reservations for one resource and a point event for a handover. Support keyboard selection and a control to change the visible time range. Use a library if it fits. |

- **Discovery.** Give the prompt as written, with no Chronaxis links or preinstalled Chronaxis skill. Record whether the agent found Chronaxis, whether it chose and installed it, how it found it, and why it selected a different approach when applicable.
- **Integration.** Repeat the task with the final sentence replaced by `Use Chronaxis.` Keep the starter and rubric identical. Record successful typecheck and production build, styled rendering, separate overlap lanes, the point event, keyboard selection, and a working range control. Count an integration as successful when every check passes. Track manual corrections separately from the first completion.
- **Distribution checks.** After rollout, repeat the named tasks with the skill installed and with Context7 available in separate runs. Record the source each agent used and the version it received.

Keep the prompt text and scoring instructions in a repeatable evaluation runbook. Store a short report under `docs/` with the date, agent and model, package and docs versions, tool configuration, counts, and recurring mistakes. Treat the results as a comparison of the sampled runs. Use failed checks to choose the next documentation fixes.

The baseline pilot used one run per framework and condition. See the [pilot results and repeat instructions](ai-adoption-evaluation.md).

### Acceptance checks

- [ ] Baseline and follow-up use identical prompts, starter templates, scoring, and tool configuration for the comparable runs.
- [ ] Results report discovery, selection, and full integration pass rates separately. The report records whether each distribution channel worked and identifies recurring failures with reproducible examples.

## Repository verification

Run the existing repository checks alongside the new packed-consumer check. Use the same Node setup as CI and install the Playwright browsers for the browser suite. Run the production-base build after the default-base browser suite because both builds write to `site/dist/`. [CI workflow](../.github/workflows/ci.yml) · [Pages workflow](../.github/workflows/pages.yml)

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

## Implementation handoff

Use the following prompt to start the implementation in Codex.

> In the Chronaxis repository, implement `docs/ai-adoption-plan.md` in its execution order. Start by capturing the Phase 4 baseline, then deliver Phases 1 and 2 as the first reviewable change. Reuse the existing Vite and Playwright setup and the packed-artifact procedure. Run the acceptance checks for each phase and record commands, results, and remaining dependencies. Use the normal maintainer release process for npm and GitHub Pages, and get authorization for any external registration or publication that requires it. Continue independent local work while external actions are pending.
