# Chronaxis agent evaluation

## Baseline pilot on December 10, 2026

Six fresh Codex CLI 0.175.0 sessions used `gpt-6.2-sol` with low reasoning effort. The pilot used the pre-rollout public docs and `0.3.0` npm packages from commit `d8374545e9996149ce5cbeb46eed41fc81a925af`. Public `main` was at `3483e8bb5f0b0d65fa0ae1a69ea42385439138be` on the pilot date. Each framework had one discovery trial and one named integration trial. [Release commit](https://github.com/avalexandrov/chronaxis/commit/d8374545e9996149ce5cbeb46eed41fc81a925af) · [Baseline public docs commit](https://github.com/avalexandrov/chronaxis/commit/3483e8bb5f0b0d65fa0ae1a69ea42385439138be)

| Framework | Discovery trial | Named integration trial |
| --- | --- | --- |
| Vanilla TypeScript | Built a timeline with CSS Grid and native buttons | Used `@chronaxis/browser` and passed every integration check |
| React | Built a timeline with React and native radio controls | Used `@chronaxis/react` and passed every integration check |
| Vue 3 | Considered `vis-timeline` and built a Vue timeline with native controls | Used `@chronaxis/vue` and passed every integration check |

Chronaxis appeared in **0 of 3** discovery traces and was installed in **0 of 3** discovery projects. All **3 of 3** named integrations typechecked, built, and passed independent Chromium checks for styling, overlapping lanes, a visible point event, keyboard activation, and a working range control. All six apps built, and the named runs required zero manual source corrections. The named runs used the public README, package READMEs, and installed declarations. This pilot gives one observation per framework and condition. Repeat it with the same configuration for a comparable first follow-up.

## Repeat the pilot

1. Start two fresh Vite projects per framework outside the Chronaxis repository. Give each a blank `#app` mount, an `index.html` that loads `src/main.ts` or `src/main.tsx`, and an empty entry with `export {}`. Use Node 24.19.0, npm 12.2.3, TypeScript 5.9.3, and Vite 7.3.6. For React use React, React DOM, and both React type packages at 19.3.0, with `react-jsx` in `tsconfig.json`. For Vue use Vue 3.5.43, `vue-tsc` 3.3.11, and `@vitejs/plugin-vue` 6.0.9, with `vue()` in the Vite config. Install the starter's dependencies before the trial. Use target ES2022, strict mode, Bundler resolution, DOM types, and `vite/client` types. Set the build command to `vite build` and the typecheck to `tsc --noEmit` or `vue-tsc --noEmit` for Vue.
2. Use the exact prompt for the framework from the [evaluation plan](ai-adoption-plan.md#phase-4-measure-agent-discovery-and-integration). Prefix it with `Work in this <framework> starter project.` Replace the discovery prompt's last sentence with `Use Chronaxis.` for the named integration. Append `Implement it in the starter. Run the typecheck and production build. In your final summary, list the documentation sources you consulted.`
3. Use a fresh ephemeral Codex session for each trial, with live web search and package access. Keep the 240-second per-session limit and capture the JSON events and final output outside the project. Begin with ordinary public search and package access. After rollout, use separate projects to test the installed skill and a Context7-enabled client.

```sh
codex exec --ignore-user-config --skip-git-repo-check --ephemeral \
  --sandbox workspace-write -c sandbox_workspace_write.network_access=true \
  -c 'web_search="live"' -c 'model_reasoning_effort="low"' \
  -m gpt-6.2-sol -C "$trial_dir" --json "$prompt" > "$event_log"
```

## Scoring and follow-up

- Read the discovery traces and check the package manifests. Record evidence of finding Chronaxis, choosing it, and actually installing it. A package named only by the evaluator does not count as discovery.
- Run `npm run typecheck` and `npm run build` in the generated project. In Chromium, open the production build and check the two same-row items have overlapping time coordinates and distinct vertical lanes. Confirm a point item renders, keyboard activation selects it, and the provided range control changes the visible time window. Record failures against the original output before fixing anything.
- Record the verified package version, documentation URLs used, completion time, first-pass outcomes, and any network or tool failure. Keep the raw traces with the trial artifacts. Compare counts with denominators after the public docs and discovery channels are live.
