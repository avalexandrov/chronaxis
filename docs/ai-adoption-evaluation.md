# Chronaxis agent evaluation

Across four pilots on December 10–11, 2026, **all 12 sessions explicitly asked to use Chronaxis passed the integration checks**. When the prompt left the library choice open, agents installed Chronaxis in all three projects with the skill preinstalled and in none of the nine other projects.

Each pilot covered Vanilla TypeScript, React, and Vue 3. Each framework had one unnamed discovery task and one named integration task. With only one observation per framework and task in each condition, these results describe the 24 sessions. They cannot establish a causal effect or predict how often agents will find Chronaxis in other projects.

## Results

| Outcome | Baseline | Follow-up | Context7 enabled | Skill installed |
| --- | ---: | ---: | ---: | ---: |
| Agent action mentioned Chronaxis in an unnamed task | 0/3 | 0/3 | 0/3 | 3/3 |
| Agent chose and installed Chronaxis in an unnamed task | 0/3 | 0/3 | 0/3 | 3/3 |
| Named integration passed every check | 3/3 | 3/3 | 3/3 | 3/3 |
| App passed independent typecheck and build | 6/6 | 6/6 | 6/6 | 6/6 |
| Session called Context7 | 0/6 | 0/6 | 5/6 | 0/6 |
| Session retrieved Chronaxis documentation from Context7 | 0/6 | 0/6 | 3/6 | 0/6 |
| Session read the installed Chronaxis skill | 0/6 | 0/6 | 0/6 | 6/6 |

All trials used fresh Codex sessions. Projects that installed Chronaxis used the [0.3.0 release](https://github.com/avalexandrov/chronaxis/commit/d8374545e9996149ce5cbeb46eed41fc81a925af). The named integrations used `@chronaxis/browser`, `@chronaxis/react`, or `@chronaxis/vue` according to the framework.

### December 10 · Baseline and follow-up

The baseline used the [pre-rollout documentation](https://github.com/avalexandrov/chronaxis/commit/3483e8bb5f0b0d65fa0ae1a69ea42385439138be). The follow-up repeated the same tasks after the [public rollout](https://github.com/avalexandrov/chronaxis/commit/a8c922b2734fd101356eb6407f79b1ef9f5302c1) with ordinary web search and package access. Both sets of unnamed projects used native controls. The Vue sessions also considered `vis-timeline`. Named sessions used public READMEs and installed declarations.

An independent check of [Context7](https://context7.com/avalexandrov/chronaxis) reported 144 indexed snippets. Three queries returned the matching quickstarts. The Vanilla response showed the stylesheet import, stacked overlap, a milestone without `end`, and `setRange()`. The React and Vue responses showed framework-specific refs, initial ranges, and viewport updates.

### December 11 · Context7 enabled

Five sessions completed 22 Context7 calls, including seven successful Chronaxis documentation queries. All three named sessions retrieved Chronaxis documentation. The unnamed React and Vue sessions queried other libraries, and the unnamed Vanilla session made no Context7 calls. All three unnamed projects used native controls.

### December 11 · Skill installed

Each project started with the [public skill](https://github.com/avalexandrov/chronaxis/blob/a8c922b2734fd101356eb6407f79b1ef9f5302c1/skills/chronaxis/SKILL.md) already visible to Codex and Context7 disabled. All six sessions read `SKILL.md` before their first Chronaxis installation attempt. The three unnamed integrations also passed every Chromium check without manual source corrections. These trials measured selection after the project had already exposed Chronaxis to the agent.

## Repeat the pilot

### Prepare six projects per condition

Create two fresh Vite projects per framework outside the Chronaxis repository. Install the starter dependencies before each trial. Use a blank `#app` mount, an `index.html` loading `src/main.ts` or `src/main.tsx`, and an entry file containing only `export {}`.

| Starter | Recorded versions and settings |
| --- | --- |
| All projects | Node 24.19.0, npm 12.2.3, TypeScript 5.9.3, Vite 7.3.6. Use ES2022, strict mode, Bundler resolution, DOM and `vite/client` types. |
| React | React, React DOM, `@types/react`, and `@types/react-dom` at 19.3.0. Use `react-jsx`. |
| Vue 3 | Vue 3.5.43, `vue-tsc` 3.3.11, and `@vitejs/plugin-vue` 6.0.9. Enable `vue()` in Vite. |

Set the build script to `vite build` and the typecheck script to `tsc --noEmit` or `vue-tsc --noEmit` for Vue. Record the actual versions and documentation revisions available on the trial date. Public search results and package versions can change.

### Run each task

1. Choose the [framework prompt](ai-adoption-plan.md#phase-4-measure-agent-discovery-and-integration). For the named task only, replace the last sentence with `Use Chronaxis.`
2. Prefix the task with `Work in this <framework> starter project.` Append `Implement it in the starter. Run the typecheck and production build. In your final summary, list the documentation sources you consulted.`
3. Set `trial_dir` to the project path, `prompt` to the assembled prompt, and `event_log` to a unique file outside the project. Use a fresh ephemeral session with a 240-second limit enforced by the runner. The pilots used Codex CLI 0.175.0.

```sh
codex exec --ignore-user-config --skip-git-repo-check --ephemeral \
  --sandbox workspace-write -c sandbox_workspace_write.network_access=true \
  -c 'web_search="live"' -c 'model_reasoning_effort="low"' \
  -m gpt-6.2-sol -C "$trial_dir" --json "$prompt" > "$event_log"
```

For the baseline and follow-up, use the command as written. For the Context7 condition, insert these flags before `-m` and verify that the server resolves `/avalexandrov/chronaxis` before starting the trial.

```text
-c 'mcp_servers.context7.command="npx"'
-c 'mcp_servers.context7.args=["--yes","@upstash/context7-mcp@4.9.9"]'
-c 'mcp_servers.context7.required=true'
-c 'mcp_servers.context7.startup_timeout_sec=30'
```

For the skill condition, run `npx skills add avalexandrov/chronaxis --skill chronaxis --agent codex --copy --yes` in the project. Confirm that Codex sees the skill metadata under `.agents/skills/chronaxis/`. Add `-c 'mcp_servers={}'` to the base command to disable MCP servers.

### Score the original output

- **Discovery and selection.** For unnamed tasks, count an agent action that explicitly references Chronaxis. Exclude startup metadata and evaluator text. Check the package manifest and installation separately.
- **Tool use.** Count completed Context7 calls from `mcp_tool_call` events with `server: context7`. Count retrieval when `query-docs` returns Chronaxis code or source links. Count skill use when a completed tool call reads the installed `SKILL.md`.
- **Integration.** Independently run `npm run typecheck` and `npm run build`. In Chromium, verify styling, two same-row items that overlap in time but occupy distinct vertical lanes, a visible point event, keyboard selection, and a working range control. Require every check to pass.
- **Record keeping.** Save the raw traces and final responses with the trial artifacts. Record elapsed time, documentation URLs, tool failures, first-pass results, and any manual corrections. Report counts with denominators for each condition.
