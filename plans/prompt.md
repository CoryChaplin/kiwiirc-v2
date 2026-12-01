# KiwiIRC – Complete Application Modernisation & Architectural Recreation

## 0. Starting Point & Prior Work

Read this section first. It describes what the branch actually contains, so that no stage starts from a wrong assumption.

### The branch

This branch is upstream `master` plus three temporary folders. The application in `src/` is still the **Vue 2.7** application:

- Vue 2.7, built with `@vue/cli-service` 5 (webpack under the hood), configured by `vue.config.js`.
- Jest 27 through `vue-cli-service test:unit`.
- Yarn 1.
- Font Awesome 4.7 webfonts, `vue-virtual-scroller`, Tinycon, full Lodash.
- Three message layouts: Modern, Compact and Inline.

**The Vue 2 to Vue 3 migration is part of this work.** It is not already done.

The temporary folders are:

- `build-temp/`: a standalone webpack build (no Vue CLI) taken from the earlier Vue 3 work (`vue3-20260317-all`, see below). It omits Lexical and uses the upstream `virtua` package instead of the `ItsOnlyBinary/virtua#vue3-kiwiirc` fork. Find out why the fork existed before dropping it.
- `docs-temp/irc-specifications/` and `docs-temp/ircv3-specifications/`: the reference specifications.
- `plans/`: this prompt, and the planning files described in section 20.

Delete `build-temp/` and `docs-temp/` at the end of the modernisation, once nothing refers to them.

### Earlier Vue 3 work to use as reference

A lot of Vue 3 work already exists on other branches. Do not merge it blindly, because this is a recreation. Do read it before designing the same area again: it records solved problems, rejected approaches and bugs that were already found once.

Read it with git (`git fetch <remote>`, `git log -p`, `git show`), not through the GitHub web interface.

In `ItsOnlyBinary/kiwiirc` (normally the `origin` remote):

| Branch | Contents |
|---|---|
| `vue3-20261119` | The previous agent-driven attempt from Vue 2.7 `master`: a complete Vue 3 migration, then 11 of 24 modernisation plans. See "The previous attempt" below |
| `vue3-20260317-all` | Combined Vue 3 port: new build system, Vue 3 compliant code, Font Awesome 7, loading splash screen, new StateBrowser, virtua message list, Lexical input |
| `vue3-20260317-lexical` | Lexical IRC input: code nodes, boundary tracking, clipboard, and `Html2Irc.js` improvements |
| `vue3-20260317-virtua` | virtua message list |
| `vue3-20260317-statebrowser` | New StateBrowser |
| `vue3-20260317-vitest` | Switch from Jest to Vitest |
| `vue3-20260301-state` | New `state.js` |
| `vue3-20260301-kiwi-require` | `kiwi.require` working with the new build |
| `vue3-20260301-tanstack` | Alternative message list using TanStack Virtual |
| `vue3-20250326-typingusers` | Typing users list |
| `vue3-20250226-labelled-response` | IRCv3 labelled-response experiment |
| `vue3-20250321-espluging` | Experiment injecting code into `__webpack_require__` for plugins |

In `CoryChaplin/kiwiirc-v2`:

- `europnet-vue3`: `vue3-20260317-all` plus fixes found while running the Vue 3 port in production. Ignore the europnet-specific commits (theme, branding). The fixes are listed under "Known Vue 3 pitfalls" in section 3.
- `esm-plugins-proto`: an ES module plugin API without CommonJS, built on top of `europnet-vue3` (see section 5).

Plugins already ported to Vue 3 ES module plugins (branch `vue3-esm`):

- `CoryChaplin/kiwiirc-plugin-asl`
- `CoryChaplin/plugin-emojis`

### The previous attempt: `vue3-20261119`

Between 21 November and 1 December 2026, agents ran an earlier version of this work on `ItsOnlyBinary/kiwiirc` `vue3-20261119` (at commit `2f0faeba`).

- `plans/` migrated `master` from Vue 2.7 to Vue 3.5 in six phases, without `@vue/compat`.
- `plans2/` then ran 11 of 24 modernisation plans.
- At `2f0faeba`, the branch installs, builds, and passes 314 unit tests. Its lint fails on a fresh clone (see section 11).

A full review is in `plans/review-vue3-20261119.md` on `CoryChaplin/kiwiirc-v2` branch `v3-prompt-review`. Read it in the map stage.

**This is the most complete prior work for this prompt.** Do not redo what it did well: port it, adapting it to the requirements here. Each item below is referenced again in the section it belongs to.

**Reuse, after review:**

- The Vue 2 to 3 migration sequence in `plans/vue3-migration.md` and its six phase plans (section 2).
- The plan format of `plans2/`. Each plan is 70 to 130 lines, and gives the files touched, the interfaces produced, a "Review Focus" list and one verification gate (section 20).
- The test stack (section 11):
  - Vitest configuration;
  - Playwright configuration;
  - the mock IRC WebSocket server `tests/e2e/mock-irc-server.js`.
- `plans2/baseline-metrics.md`: Vue 2 bundle sizes, measured before any change (section 7).
- Dependency removals: `src/helpers/utils.js` replaces lodash, `src/libs/FaviconBadge.js` replaces Tinycon, and `fetch()` replaces xhr (section 6).
- The icon system: `<KiwiIcon>`, the build-time icon generator, and the plugin icon registry `kiwi.icons` (section 12).
- Persistence (sections 17 and 18):
  - separate storage scopes, with a one-way migration of the old `kiwi-state` record;
  - the persistent `IgnoreManager`;
  - the `partingBuffers` guard against buffers reopening during a PART.
- The IRCv3 middleware registry in `src/libs/ircv3/`, and the full IRC formatting support in `src/helpers/IrcColours.js` (section 9).
- `plans2/irc-framework-improvements.md` (section 10).
- From the CSS work (section 13):
  - the Safari 14.1 techniques;
  - the deterministic theme builder `scripts/build-themes.js`;
  - the 12 theme sources.
- The container-size layout (`src/composables/useLayout.js`) and the embedded mode in `src/embed.js` (section 14).

**Do not repeat:**

- The planned embed pool, which moves live embeds with `<Teleport>`. Moving an iframe reloads it, and moving a video pauses it (section 7).
- Draft IRCv3 capabilities requested unconditionally (section 9).
- Marking new internal modules `'kiwi public'` by default. Public modules grew from 91 to 117 (section 5).
- Compiling all of `src/` to CommonJS, which leaves nothing to tree-shake or lazy-load (section 5).
- Performance "benchmarks" run in jsdom (section 7).
- One commit per plan, of up to 7,400 changed lines (section 2).
- A project memory that grew to 226 lines and cites commits that no longer exist (section 20).
- A design overview that contradicts its own constraints (section 20).
- A "legacy override" block that switches lint rules off (section 19).
- Gaps against this prompt: no code blocks, RTL, screen reader support, security work or loading screen. Plan 12 also redesigned the Lexical input without reading `vue3-20260317-lexical`.

## 1. Overall Objective

> **This prompt is a baseline, not a restriction.** It lists known goals and pain points, but it is certainly incomplete. There are improvements the author has not thought of, or knows are needed but has not written down. Everything is open to improvement, replacement or removal, and new features are welcome. Proactively identify and propose further improvements in architecture, UX, accessibility, performance, security, IRC features, developer experience, documentation and anything else you find. Record them in the plans, with reasoning. Implement those that are clearly beneficial and consistent with the direction here. Record the larger or more uncertain ones in `revisit-decisions.md`, or ask. Do not treat the absence of something from this prompt as a reason not to do it.

Carry out a comprehensive modernisation and substantial architectural recreation of KiwiIRC.

This is not intended to be a conservative migration, a visual refresh or simply an exercise in making the existing application work with newer dependencies.

The application has accumulated considerable technical debt, inconsistent architecture, problematic CSS, outdated dependencies and historical design decisions that are increasingly restrictive.

The objective is to rethink and rebuild the application into a clean, modern, high-performance, maintainable and extensible codebase that can support the next decade of web-based IRC.

**Most of the application should be considered available for redesign or complete rewriting.**

Do not preserve existing implementations simply because they already exist. Existing code should primarily serve as a reference for understanding functionality, behaviour, integrations and user expectations.

This applies to:

- Application architecture and lifecycle.
- Vue components and application logic.
- Global state and state management.
- Event handling and communication.
- CSS, SCSS and theming.
- Configuration structure.
- IRC input and message handling.
- Message rendering and virtualisation.
- Network, channel and user management.
- Media handling.
- Testing infrastructure.
- Build and dependency infrastructure.

There is no general requirement for backwards compatibility with the existing internal architecture, CSS, themes or configuration structure.

Existing functionality and desirable user experiences should be retained, but the underlying implementation can change substantially.

The application should remain recognisable to existing users while becoming considerably cleaner, more consistent and more capable.

## 2. Planning & Implementation Approach

Before making significant changes, investigate the existing application thoroughly.

Understand its architecture, dependencies, build process, plugin system, configuration, IRC integrations, styling and existing conventions.

Identify technical debt, architectural problems, performance bottlenecks and opportunities for improvement.

Produce a comprehensive modernisation plan before beginning substantial implementation.

### Use agents to control context, within a strict budget

The codebase has a large number of files, so investigation and planning must not be done in a single context. But usage limits are a hard constraint. A run that hits the limit loses every agent still running, so work must be staged, capped and resumable.

**Stages.** Run one stage per session. Stop after each stage, update `plan-memory.md`, and do not chain all stages in one run.

1. **Map.** The coordinator alone writes `plans/codebase-map.md`: directory map, key modules, entry points, conventions, and a summary of the prior work in section 0. It also splits this prompt into `plans/requirements/<area>.md` files, so that later agents read only the requirements for their area. Every later agent reads the map instead of scanning the tree again.
2. **Outline.** Write `plans/outline.md`: a fixed list of plans (aim for 10 to 15), their phases, dependencies, owners, and the v3.0 or v3.x classification (see "Scope and priorities" below). Do not create more plans later without recording why in `plan-memory.md`.

   For each plan, say which parts of `vue3-20261119` (section 0) it ports, adapts or replaces, and why.
3. **Investigation and plans.** Run in batches, one agent per plan.
4. **Cross-plan review.** One agent checks the plans for conflicts, gaps and dependency problems between phases. It also checks:
   - the plans' factual claims against the code, because agents sometimes describe code that does not exist;
   - that no design document contradicts the global constraints. In `vue3-20261119`, the design overview specified `@container` and `@layer`, which its own constraints forbade.

**Agent rules.**

- **Concurrency cap:** never run more than 3 agents at once. Start the next batch only when the previous one has finished and its output is on disk.
- **Model tiering:** use Haiku or Sonnet at low or medium effort for file discovery and fact gathering. Use Opus for the outline, architectural decisions and the cross-plan review. State the model and effort in every agent brief.
- **Small briefs:** each brief is self-contained and says:
  - what the agent owns;
  - the exact files and documents to read (a list of paths, not "investigate X");
  - the output file in `plans`;
  - what done looks like.
- **Small returns:** agents return at most 150 words: the path they wrote, its status, and any blocking questions. Details stay in the plan files.
- **Write early, write often:** each agent creates its output file immediately, with a `status: in-progress` header, and adds findings section by section. An agent that is stopped must leave usable partial output.
- **Resumable:** before starting any task, check `plans/` and `plan-memory.md`. Skip anything marked `status: done`, and continue anything `in-progress` from where it stopped. Never regenerate a finished plan unless asked.
- **Shared files:** only the coordinator writes `plan-memory.md`, `revisit-decisions.md`, `irc-framework-improvements.md` and `questions.md`. Agents put their contributions in their return or in their own plan file.

**Implementation.** Agents may investigate in parallel, but only one agent at a time changes code on the branch. This avoids conflicting edits without needing worktrees.

### Scope and priorities

This prompt describes more than one release. In the outline, classify every requirement as either:

- **v3.0 (release blocker):** required before v3.0 can be released.
- **v3.x (follow-up):** can ship after v3.0 without forcing a later redesign.

Record the classification in `plans/outline.md`, and add it to `questions.md` for the maintainer to confirm.

Proposed default (to confirm):

- **v3.x candidates:**
  - use as an importable module in other Vue 3 projects;
  - the MediaViewer popout and floating window;
  - the three additional themes;
  - the Bubbles layout;
  - IRCv3 features that are not supported today, other than those listed below.
- **v3.0 must include:**
  - Vue 3;
  - the build system decision;
  - the plugin API, with module replacement;
  - the state redesign;
  - virtualisation;
  - the Lexical input;
  - the CSS and theme architecture, with the nine classic themes;
  - the recurring pain points in section 18;
  - accessibility basics;
  - the documentation.

v3.0 is finished when every v3.0 item meets its acceptance criteria and the verification gate in section 21 passes.

Design v3.0 so that v3.x items can be added without rework. For example, the theme token system must already be able to express High Contrast.

### Planning requirements

- Create a `plans` directory within the project.
- Store all modernisation plans and related planning documents in this directory.
- Break the overall modernisation into logical, independently manageable phases.
- Avoid plans that attempt to change too many unrelated areas simultaneously.
- Identify dependencies between phases and establish a sensible implementation order.
- Document important architectural decisions and their reasoning.
- Include risks, testing requirements and acceptance criteria.
- Keep plans updated as implementation progresses.

Each plan should clearly identify:

- Objectives and scope.
- Existing problems being addressed.
- Expected outcomes.
- Areas of the application affected.
- Dependencies on other plans.
- Potential risks and compatibility issues.
- Testing and acceptance criteria.
- Outstanding questions or decisions requiring clarification.

Do not blindly follow the original plan if implementation reveals a better approach.

The plans should provide sufficient direction to allow implementation in a clean context without relying on previous conversations.

### Implementation principles

- Work on the current Git branch.
- Do not create Git worktrees.
- Do not introduce unnecessary backwards-compatibility layers.
- Do not retain obsolete architecture simply because it already exists.
- Prefer clean replacement implementations over incremental patching where appropriate.
- Implement changes incrementally.
- Keep the application in a working state between meaningful phases.
  - Exception: the first phase (Vue 3 and the new build system) cannot be split into steps where the application runs. The application must build, boot and connect at its end.
  - `vue3-20261119` did this phase without `@vue/compat`, in six phases, each ending with a test gate: toolchain, core state, plugin API, entry point, components, verification (`plans/vue3-migration.md`). Start from that sequence and its gates rather than designing a new one. `@vue/compat` is therefore not needed.
- Commit at every step where the build and the relevant tests pass. Keep commits small and focused, with messages that say what changed and why, so that `git bisect` stays usable. Never commit a broken build, except inside the first phase.
- A plan ends in several commits, not one. Aim for at most about 800 changed lines per commit, excluding generated files and lockfiles. `vue3-20261119` committed each plan as a single commit of up to 7,400 changed lines, which nobody could review.
- Ask questions when important architectural or design decisions are ambiguous, without stopping the work:
  - write the question in `plans/questions.md`, with the options and your recommendation;
  - continue with the recommended option;
  - record it in `revisit-decisions.md`.

  Stop and wait only when every option would be expensive to reverse.

Independently determine the appropriate tools, models and level of reasoning for each task. Use efficient approaches for routine investigation and escalate difficult unresolved problems when necessary.

## 3. In-Depth Architectural Recreation

Treat this as a substantial architectural recreation rather than a conventional migration.

The existing application should be treated as a reference for understanding its functionality, not as a blueprint for the replacement architecture.

Question whether existing files, modules, abstractions, data structures and responsibilities are still appropriate.

Investigate the application at a deeper level, including:

- Application initialisation and lifecycle.
- Global state and state management.
- Event handling and event propagation.
- Network and connection management.
- IRC protocol handling.
- Channel, user and message management.
- Message storage and history.
- Plugin loading and module replacement.
- Configuration and runtime settings.
- Component communication.
- UI layout and navigation.
- Media handling and embedded content.
- CSS and theming.
- Persistence and user preferences.

### Particular attention to state.js

Give `state.js` and the application's overall state architecture particularly thorough investigation.

This is an important part of the application and should not be treated as an ordinary refactoring task.

Investigate its current responsibilities, structure, dependencies and impact throughout the application.

Determine whether its existing design is appropriate or whether it should be substantially redesigned, divided into smaller modules or removed entirely.

An earlier redesign exists on `vue3-20260301-state` (see section 0). Evaluate it first.

Consider:

- Separation of responsibilities.
- State ownership and lifecycle.
- Coupling between unrelated application areas.
- Unnecessary global state.
- Reactive performance.
- Memory consumption.
- Message and buffer lookup performance.
- Unnecessary reactive updates.
- Component dependencies on internal state implementation.
- Persistent application data versus transient runtime and presentation state.

The replacement architecture should have clear ownership boundaries and avoid unnecessary global reactivity.

Pay particular attention to performance when handling large numbers of networks, channels, users and messages.

Do not assume that a single central state module is necessary.

The final architecture should make it clear where state lives, who owns it, how it changes and how other parts of the application consume it.

### Review of User, Buffer and Message state

Review the User, Buffer, Message (and Network) state models specifically. Classes with methods, internal mutable fields, circular references or private fields may not behave well with Vue 3's reactivity system.

Investigate and address:

- Class instances wrapped in `reactive()` Proxies: identity mismatches between raw and proxied objects (`===` comparisons, `Map`/`Set` keys, `indexOf`), `this` binding inside methods, and private (`#`) fields, which do not work through Proxies.
- Circular references (for example message to buffer to network to user) and the cost and risk of deep reactive traversal.
- Whether objects should be plain data with separate functions or composables instead of classes, or classes marked with `markRaw`/`shallowRef`/`shallowReactive`, or a store with explicit update methods and targeted triggers.
- Large collections: message arrays that are deeply reactive when only length or append events matter. Prefer `shallowRef`, `shallowReactive`, `markRaw`, or non-reactive storage with explicit change notification.
- Per-user data duplicated across buffers, and lookup by nick, account or hostmask. Use maps keyed by IRC case-mapped names.
- Mutation during rendering, and watchers or computed values that fire excessively.
- Memory use and garbage collection for large numbers of messages and users.
- Serialisation: ensure persistence never needs to walk reactive class graphs.
- Plugin-visible objects: expose stable, documented read APIs rather than raw internal objects.

Decide the model based on measured behaviour (reactivity-trigger counts, memory and render benchmarks with large buffers and nicklists), and document the decision and alternatives in `revisit-decisions.md`. Add unit tests that verify reactivity (updates trigger, and non-updates do not) for these models.

The two earlier Vue 3 lineages made opposite choices, which gives a ready-made comparison:

- `europnet-vue3` uses `shallowReactive` classes. This is cheaper, but it needs discipline: see "Known Vue 3 pitfalls" below.
- `vue3-20261119` uses deeply reactive classes: `reactive(this)` for users, buffers and networks, with `markRaw` messages. This avoids those pitfalls, but its cost with large nicklists was never measured.

Measure both with the harness from section 7 before choosing, or explain why a third model is better.

Whatever the model, look users up with the network's `CASEMAPPING`. Both lineages still use `toUpperCase()` or `toLowerCase()`, which treats `[]\` and `{}|` as different characters under `rfc1459`.

### Known Vue 3 pitfalls

The earlier Vue 3 port (`europnet-vue3`, see section 0) hit the following bugs in real use. The new design must avoid each of them, and each should have a regression test.

Most of them share one cause. Vue 2's deep observers saw in-place changes to nested plain objects. Under Vue 3, with `shallowReactive` models, the same changes are invisible.

- `Message` returned `reactive(this)`. Every read in the message list (sorting, filtering, markers, rendering) was then tracked, and nested objects were proxied as they were read.
- A user's per-buffer `modes` array was mutated in place on a plain object. After `+o` or `+v`, the nicklist showed neither the new group nor the prefix.
- `UserState.typingState` was mutated in place, so typing indicators never showed.
- Importing a saved state replaced `shallowReactive` objects (`user_settings`, `network.connection`, `network.settings`, `buffer.settings`) with plain parsed objects. After a reload, changes no longer updated the UI or triggered persistence.
- The nicklist re-sorted as a whole and jumped on every change. It needs incremental sorting, and a scroll position kept per buffer.
- Message lists were unmounted and rebuilt on every buffer switch. Setting the message HTML again cost about 200 ms per switch in a production profile. Recently viewed buffers should stay alive.
- Vue 2 transition class names (`-enter`, `-leave`) were left in place, so transitions silently did nothing.
- The `ready` event fired before the application was mounted, because the loading screen delays the mount. Plugins that look for the application on `ready` (plugin-asl, for example) found nothing.
- `StateBrowserBuffer` crashed on query buffers.

The corresponding commits explain each cause.

`vue3-20261119` found and fixed two more bugs inherited from `master`:

- `state.removeBuffer()` used `network.d` instead of `network.id`, so query users were never cleaned up.
- Messages arriving while a PART is in progress reopened the buffer. It added a `partingBuffers` guard (see section 18).

Keep both fixes.

## 4. Vue 3 & Application Framework

The application on this branch is still Vue 2.7 (see section 0). Migrating it to Vue 3 is part of this work. Earlier Vue 3 port branches exist and record the problems already met, but they still carry substantial Vue 2-era patterns and technical debt.

Migration documentation:

https://github.com/vuejs/v3-migration-guide

Use this opportunity to properly redesign the Vue application rather than simply porting it and then cleaning up individual migration issues.

Requirements:

- Prefer the Composition API and `<script setup>`.
- Reconsider component boundaries and responsibilities.
- Remove unnecessary global mixins and legacy compatibility patterns.
- Improve separation of concerns.
- Establish consistent component communication.
- Avoid excessive global reactivity.
- Simplify application lifecycle management.
- Remove unnecessary abstractions.
- Ensure components remain maintainable and independently understandable.

The result should be a properly modern Vue 3 application rather than a Vue 2 application with newer syntax.

Keep JavaScript as the programming language. Do not migrate the application to TypeScript.

Any module or component exposed through the public plugin API must retain the functionality required for external plugins to replace or extend it.

## 5. Build System & Plugin Architecture

Investigate replacing the existing Webpack and CommonJS build architecture with Vite and native ES modules.

This is a preferred direction, but not an unconditional requirement.

The existing plugin architecture is important: its functionality must not be lost (see "Plugin API redesign" below for what may and may not change).

### Plugin system requirements

The existing externally relevant plugin capabilities must remain available, in the same or an improved form. The existing entry points and names do not need to be kept: they are open to replacement and reinvention.

Plugin capabilities that must be preserved include:

- Extending the UI (adding UI elements, tabs, views and sidebar content).
- Running code at startup.
- Replacing or extending application modules and components.
- Access to a public application API from plugins.
- Runtime Vue template compilation, so single-file plugins can use string templates without a build step. Keep this working with whichever build system is chosen, for example by aliasing to the full Vue build with the compiler, or by lazy-loading it only when a plugin needs it.
  - The runtime compiler uses `new Function`, so it requires `'unsafe-eval'` in a Content Security Policy.
  - Load it only when a plugin actually uses a string template, so that deployments without such plugins can use a strict CSP.
  - Document this trade-off in the hosting and plugin documentation.

Module replacement behaviour must continue to work, even if the call names and signatures change.

### Reference plugins

"No plugin functionality lost" must be checkable. In the map stage, list the published Kiwi plugins: the `plugin-*` repositories of the `kiwiirc` GitHub organisation, plus any others the maintainer names in `questions.md`. Record which plugin API calls and internal modules each of them uses.

Use that list to check the new API's coverage. Port at least three of these plugins to the new API as acceptance tests, including one that replaces a module and one that adds UI. `CoryChaplin/kiwiirc-plugin-asl` and `CoryChaplin/plugin-emojis` (section 0) already show what an ES module port of a real plugin needs.

The redesigned application should continue to expose appropriate public modules so plugins can replace or extend application functionality.

New modules are **internal by default**. Make a module public only when a reference plugin or a documented extension point needs it, and record why. Every public module is one that plugins may come to depend on, and that can no longer be refactored freely.

`vue3-20261119` made every new module public (composables, IRCv3 middlewares, `IgnoreManager`…), growing the public surface from 91 to 117 modules. It also kept `VueCompat.js`, the global mixins and `state.$set` for compatibility.

Replacing a component by overwriting the properties of its exported object (`replaceModule` in both earlier lineages) depends on timing in Vue 3. Vue caches component options per application (`propsCache`, `emitsCache`, `optionsCache`). Prefer replacement that is resolved at render time, through a component registry.

There is no requirement to retain retired internal module paths or provide compatibility aliases for components that have been deliberately redesigned or removed.

### Plugin API redesign

Retaining plugin *functionality* is a requirement. Retaining the existing plugin API *structure*, names, function signatures or internal module layout is not.

- Everything plugins can currently do must remain possible, but the API shape may change.
- Consider whether there is a better way to deliver the same capabilities (for example a clearer registration API, composables, typed-by-JSDoc extension points, lifecycle hooks, events, and well-defined slots or extension points in place of ad-hoc `addUi`-style calls).
- Adding new plugin functionality is a benefit. Consider, for example, message renderers or formatters, input commands, custom buffer types, settings panels, theme registration, IRCv3 capability hooks, scoped persistence, and plugin lifecycle (load, unload, enable, disable).
- Plugins should be isolated from internal state implementation details and use a stable, documented public surface.
- Document the new plugin API, with a migration table from the old calls (`addUi`, `addTab`, `addView`, `showInSidebar`, `addStartup`, `replaceModule`, and so on) to their replacements.
- Provide at least one example plugin exercising the full API, and cover it with tests.
- Record the reasoning and alternatives for the new design in `revisit-decisions.md`.

If a thin shim for the old names is cheap and low risk it may be offered, but it is not required. Do not let it constrain the new design.

### Vite and ESM investigation

There have already been successful experiments in this area.

Review these commits and the experimental branch carefully:

- https://github.com/CoryChaplin/kiwiirc-v2/commit/770f5c810b9e9b495f6bbea5635a2a52cb7b6c63
- https://github.com/CoryChaplin/kiwiirc-v2/commit/16106114ad0c99ef4773ad27ddad402011da4ff0
- https://github.com/CoryChaplin/kiwiirc-v2/commit/a38d2c3c2ee3870d133eb28cfc7e1e2d6f7117b2
- https://github.com/CoryChaplin/kiwiirc-v2/commits/esm-plugins-proto/

These commits are not in this branch's history. They are built on the Vue 3 port and its `build/` folder, not on the Vue 2 code here. Fetch the `CoryChaplin/kiwiirc-v2` repository and read them with git, as a reference design. Do not cherry-pick them.

In short, the prototype has three parts:

- A `kiwi:exports` registry of the public modules, generated at build time (`build/plugins/webpack/kiwi-exports.js`).
- A Babel plugin (`build/plugins/babel`) that makes the named exports of `'kiwi public'` modules replaceable through `__kiwiReplace`.
- `.mjs` plugins loaded with `import()`, sharing Kiwi's Vue runtime through an import map for `vue` and `kiwiirc` (`src/libs/EsmPlugins.js`).

The Babel transform is independent of webpack, so it should carry over to Vite as a transform plugin. The import map has browser support consequences (see "Browser support" in section 14).

`vue3-20250321-espluging` (section 0) is an earlier approach, which injected code into `__webpack_require__`. It is useful to see what was rejected and why.

Investigate how these experiments achieve module replacement and whether the approach remains suitable for the redesigned application.

Evaluate the available build approaches based on:

- Plugin compatibility.
- Module replacement reliability.
- Development experience.
- Production performance.
- Bundle size.
- Tree-shaking.
- Maintainability.
- Long-term extensibility.

If Vite and ESM can reproduce the existing behaviour reliably and cleanly, I would prefer moving in that direction.

If significant limitations exist, document them and investigate alternatives.

Do not retain Webpack or CommonJS merely because the existing application uses them.

`vue3-20261119` kept webpack and compiled all of `src/` to CommonJS, so that the existing exports loader kept working. The result shows the cost:

- nothing in the application can be tree-shaken;
- there are no lazy chunks;
- `app.js` grew from 518 KiB to 625 KiB raw as features were added.

Whatever plugin mechanism is chosen must not require compiling the whole application to CommonJS.

Do not commit to a replacement until the critical plugin functionality has been demonstrated.

### Removal of `src/thirdparty`

`src/thirdparty` must be removed. It is barely used, and the plugin system can provide everything it enables.

- Identify anything that still uses it and either delete it, move it into core if it is genuinely needed, or provide it as an optional plugin.
- Remove its build, loading and documentation references.

### Removal of `@vue/cli-service`

`@vue/cli-service` (and the wider Vue CLI toolchain, including `@vue/cli-plugin-*` packages and `vue-cli-service` scripts) **must be removed**. This is not optional.

Preferred outcome: Vite + native ESM, with the plugin module-replacement capability demonstrably working.

Fallback outcome: if no reliable Vite solution for plugin module replacement can be found, use a build system similar to the one in `build-temp/` (a standalone, non-Vue-CLI build setup). In that case:

- Review `build-temp/` thoroughly and use it as the starting point for build configuration.
- Keep the build configuration explicit and in-repo, with no hidden Vue CLI conventions.
- Document why Vite was rejected (what was tried, what failed) in `revisit-decisions.md`.
- Keep the structure compatible with a later move to Vite should the limitations be resolved.

In either case, no Vue CLI packages, `vue.config.js` or `vue-cli-service` references may remain.

### Linting configuration (ESLint and Stylelint)

`build-temp/` also contains ESLint and Stylelint configuration files. Use them as the reference for the intended code style.

- Update ESLint and Stylelint, and all related plugins and shared configs, to their latest versions.
- Migrate to the current configuration formats (for example ESLint flat config) as appropriate.
- Retain the currently wanted code style (see section 19) when migrating. The migration must not silently change formatting rules.
- Keep the Vue, accessibility (a11y) and SCSS-related rules.
- Remove rules, plugins and configs that are obsolete or that only existed for Vue CLI or Webpack.
- Ensure `yarn lint` runs cleanly on the final codebase.

## 6. Dependency Modernisation

Update project dependencies to their latest compatible versions wherever possible.

Requirements:

- Audit all existing dependencies.
- Remove unused, redundant and obsolete packages.
- Replace outdated libraries where meaningful improvements are available.
- Prefer actively maintained libraries.
- Consider performance, bundle size and long-term maintenance.
- Avoid introducing dependencies without justification.
- Ensure compatibility with the chosen build architecture.

Use Yarn for package management and dependency operations.

- Update Yarn to the latest stable version and pin it in `package.json` via the `packageManager` field (with hash), as Corepack will be used. Remove any other Yarn version pinning (for example committed old release files or `.yarnrc` leftovers) and document `corepack enable` in the development instructions.
- Only currently supported Node.js LTS versions need to be supported. Set `engines` accordingly, and use those versions in CI. Do not carry compatibility workarounds for older or non-LTS Node versions.

Particular attention should be given to reducing unnecessary legacy dependencies, including:

- `@vue/cli-service` and all Vue CLI packages (must be removed; see section 5).
- Full Lodash dependency.
- Legacy XHR libraries.
- Tinycon.
- Font Awesome 4 webfonts.
- Unnecessary Core-JS polyfills.
- Deprecated virtualisation libraries.
- Outdated CSS tooling.

Prefer native browser functionality and focused dependencies where appropriate.

`vue3-20261119` already did much of this. Port its replacements rather than writing new ones:

- `src/helpers/utils.js` replaces lodash: `debounce`, `throttle`, `escapeHtml`, `getByPath` and `setByPath` with a prototype-pollution guard, `cloneDeep`;
- `src/libs/FaviconBadge.js` replaces Tinycon;
- `fetch()` replaces xhr in `ConfigLoader.js`.

`escapeHtml` must keep `lodash.escape` semantics, because the message renderer relies on it.

`irc-framework` 4.14 still brings in lodash, core-js, `buffer` and `stream-browserify`. Record that in `irc-framework-improvements.md` rather than working around it.

## 7. Performance & Scalability

Performance is a critical architectural requirement throughout the entire project.

KiwiIRC is an IRC application, meaning users can have many channels open simultaneously, with potentially thousands of messages in individual buffers.

The application must remain responsive and memory-efficient under heavy usage.

Pay particular attention to:

- DOM node counts.
- Memory consumption.
- CPU utilisation.
- Component rendering overhead.
- Reactive dependency tracking.
- Message and buffer lookup performance.
- Large message buffers.
- Channel switching.
- Scrolling and message history.
- Embedded content.
- Event listeners and subscriptions.
- Unnecessary watchers.
- Bundle size.
- Initial application loading.

Consider realistic worst-case usage rather than optimising solely for small datasets.

Performance must influence architectural decisions from the beginning.

### Measurable targets and benchmark harness

"Responsive" and "memory-efficient" must be measurable. In the first phase, build a repeatable benchmark harness, for example Playwright with the mock IRC server from section 11 and a scripted load. Record baselines from the current Vue 2 application before changing it. Every later performance decision, including the state model in section 3, uses this harness.

`plans2/baseline-metrics.md` on `vue3-20261119` already records the Vue 2 bundle sizes (434.7 KiB of JavaScript and 21.3 KiB of CSS with `gzip -9`, plus 495.6 KiB of Font Awesome 4 assets). Check those figures against a fresh build and reuse them.

Its `PerformanceBenchmarks.spec.js` is not a baseline. It runs in jsdom, where its 1,000-message case (with 200 trim-and-append cycles) takes 30 seconds, so it measures jsdom, not the application. Runtime performance must be measured in a real browser.

Proposed reference scenario and targets, to confirm in `questions.md`:

- **Load:** 5 networks, 50 channels, 5,000 messages in each of 10 busy channels, a channel with a 2,000-user nicklist, and 20 incoming messages per second spread across channels.
- **Buffer switch:** under 100 ms to the first rendered messages on a mid-range laptop. Report it also under 4x CPU slowdown.
- **Scrolling:** no long tasks over 50 ms while scrolling through history.
- **Memory:** a heap budget for the reference scenario, set from the baseline, which must not grow over a one-hour soak at the incoming rate above.
- **Startup:** a budget for initial compressed JavaScript and CSS (for example 200 KB for the entry chunks), and for time to interactive on a throttled slow 4G profile.

### Startup performance on slow connections

Startup on slow or high-latency connections must be treated as a first-class requirement.

- Establish baselines early, using throttled network and CPU profiles (for example slow 3G and 4x CPU slowdown), and measure time to first paint, time to interactive and transferred bytes.
- If Vite is adopted, use better bundle splitting. Keep the initial entry small, and lazy-load heavy or rarely used parts such as Lexical, the emoji picker, settings, the MediaViewer, the About page, Embedly, themes other than the active one, and locale data. Use dynamic imports, vendor chunk strategy and preloading, plus compression (gzip or brotli) and long-term cacheable hashed assets.
- Add a loading splash screen, **regardless of which build system is chosen**. It must be inline (HTML and CSS in the initial document, with no extra requests), show immediately, be themeable and namespaced to avoid host page conflicts, be accessible (`role="status"`, reduced motion), show progress or an error with a retry if loading fails, and be removed cleanly on mount (including in embedded mode).
  - An earlier implementation exists in `vue3-20260317-all` (commit "Create loading splash screen").
  - The splash screen delays the mount, so any "ready" or "mounted" event for plugins must fire after the real mount (see "Known Vue 3 pitfalls" in section 3).
- Avoid blocking requests on startup (config, theme, plugins). Load them in parallel, and make plugin loading non-blocking where possible.
- Set bundle-size budgets and check them in CI.

### Message list and Nicklist virtualisation

Investigate virtualisation for both message lists and nicklists.

The application should be capable of handling very large message buffers and channel nicklists without creating unnecessary DOM elements or component instances.

Virtua appears promising, but evaluate the available approaches before committing to an implementation.

Two have already been tried (section 0):

- virtua, on `vue3-20260317-virtua`, which needed a fork (`ItsOnlyBinary/virtua#vue3-kiwiirc`);
- TanStack Virtual, on `vue3-20260301-tanstack`.

Record what the fork changes and whether upstream virtua now covers it.

Virtualised lists cannot be tested in jsdom, because there is no layout: virtua renders no rows there. Test them in a real browser, with Playwright or Vitest browser mode.

### Embedded media preservation

An important complication is embedded content, particularly Embedly integrations.

Scrolling through message history must not unnecessarily destroy active embedded content, reset playback or cause media to reload.

Investigate suitable approaches to preserving active media and embed state while still benefiting from virtualisation.

Consider dynamic message heights, scrolling behaviour, message updates and memory management.

Choose an approach based on measured performance, reliability and maintainability.

**Embeds must never be moved in the DOM.** Under the HTML standard, removing an `<iframe>` from the document destroys its browsing context, so it reloads when inserted again. Removing a `<video>` or `<audio>` element pauses it.

`vue3-20261119` plan 15 planned to move live embeds between the message row and a parking container with `<Teleport>`. That would reload or pause them on every scroll; avoiding `display: none` does not help. Its planned jsdom test, "the `mounted` hook runs once", would have passed anyway.

Workable approaches:

- Keep the rows that hold an active embed mounted, with virtua's `keepMounted` option.
- Render embeds in an overlay layer that is never reparented, positioned over a placeholder in the row, and kept in place on scroll and resize.
- `Element.moveBefore()` keeps iframe state, but only recent Chromium supports it.

Test preservation in a real browser, by checking that the embedded page did not reload (for example, a counter inside a test iframe), not by counting Vue hooks.

## 8. IRC Input & Rich Text

Introduce a new `IrcInput` component using Lexical as its underlying editor framework.

The editor must be designed specifically around IRC formatting rather than adopting Lexical's conventional rich-text document structure.

An earlier Lexical implementation exists on `vue3-20260317-lexical` (section 0). It includes code nodes, boundary tracking, clipboard handling, `Html2Irc.js` improvements and their unit tests. Start by evaluating it against the requirements below, rather than designing from nothing.

`vue3-20261119` plan 12 (not run) designed a different Lexical engine. It has a flat two-level tree of line, text and emoji nodes, and a serialiser that picks the shortest IRC output. Its "Review Focus" lists useful serialiser edge cases:

- digits and commas after a colour code;
- choosing between `\x0F` and individual toggles;
- background without foreground.

But it has no code blocks, and it ignores `vue3-20260317-lexical`. Combine the two rather than choosing one blindly.

`src/helpers/IrcColours.js` on `vue3-20261119` already has the 0–99 colour table, with the exact values the IRC formatting specification gives for 16–98. Reuse it.

### Data model

IRC formatting must remain in a flat, IRC-oriented structure.

Do not use Lexical's standard rich-text document representation as the canonical content model.

The resulting representation should:

- Remain flat and easy to manipulate.
- Support IRC formatting directly.
- Be efficient to serialise into IRC messages.
- Support editing, selection and formatting operations.
- Avoid unnecessary nested document structures.

### Formatting support

The editor should support:

- Foreground text colours.
- Background text colours.
- Bold.
- Italic.
- Underline.
- Strikethrough.
- Monospace.
- Inline code blocks (see below).
- Emoji embedding.

Support the full intended mIRC colour range, including standard and extended colours from 0–99.

### Code blocks

Code blocks are text contained within backticks (`` `code` ``). They are an IRC-oriented monospace formatting feature and need detailed design attention, in both the editor and the message list.

**Message list rendering**

- Render code blocks in sent and received messages as styled code blocks (monospace, distinct background, padding, border radius), consistent across all four message layouts and all themes.
- Rendering must not be affected by, and must not break, surrounding IRC formatting, links, emoji, nick highlighting or channel links. Do not parse links, emoji or formatting inside a code block.
- Support copying code block content cleanly.
- Define how code blocks relate to the IRC monospace control code (`\x11`) and how they serialise, and document it.
- Define behaviour for unmatched backticks, empty code blocks, escaped backticks and adjacent code blocks.

**Creation and deletion in Lexical**

Creation and deletion of code blocks within the editor must be extremely user friendly. Investigate and design carefully:

- Typing an opening and closing backtick converts the enclosed text to a code block (live, markdown-style transformation).
- Wrapping a selection by typing a backtick or using a toolbar button and shortcut.
- Toggling code formatting on and off for a selection, including partially overlapping selections.
- Typing at the boundaries of a code block (whether text typed at the start or end is inside or outside it), with an obvious and predictable way to leave the block (for example the Right arrow key, Space or Backspace behaviour).
- Backspace at the start or end of a code block, and deleting the final character, must cleanly remove or unwrap it with no stuck or invisible formatting state.
- Undo and redo must reverse an automatic conversion (for example Backspace or Ctrl+Z immediately after conversion restores the literal backticks).
- Selection and caret behaviour, including across code block boundaries, must be correct.
- Pasting code, pasting content containing backticks and pasting from HTML.
- Interaction with other formatting (colours, bold and so on) inside and around code blocks.
- Interaction with IME composition, mobile keyboards and Safari.
- Clear visual indication in the editor of what is and is not in a code block.

Include comprehensive unit and Playwright tests for these editing flows.

### HTML and IRC conversion

HTML-to-IRC conversion is an important area requiring detailed testing.

The resulting IRC formatting codes should be as short and efficient as possible while preserving the intended formatting.

Pay attention to:

- Formatting transitions.
- Colour changes and resets.
- Nested and overlapping HTML formatting.
- Pasted content.
- Existing IRC formatting codes.
- Adjacent digits and commas following colour codes.
- Newlines.
- Emojis.
- IRC message length limitations.

Develop comprehensive automated tests covering correctness and output efficiency.

The editor should also provide a clean, documented interface for application components and plugins that need to interact with it.

## 9. IRC & IRCv3 Compatibility

This is an IRC client, so protocol correctness is essential.

All existing and new IRC functionality must follow the relevant RFC and IRCv3 specifications.

Documentation and relevant specification material can be found in `docs-temp`: the base IRC protocol in `docs-temp/irc-specifications/`, and IRCv3 in `docs-temp/ircv3-specifications/`.

### IRCv3 architecture

Review existing IRCv3 support and establish a clean, extensible architecture for protocol features.

I would eventually like the application to support all IRCv3 features wherever practical.

Some features may require changes or additional functionality in `irc-framework`.

Keep this future direction in mind when designing the architecture, UI, state and protocol handling.

Requirements:

- Review existing IRC and IRCv3 support.
- Identify missing features and limitations.
- Consider which features can be implemented during modernisation.
- Identify features requiring improvements to `irc-framework`.
- Keep protocol handling separate from presentation where appropriate.
- Ensure new features follow their relevant specifications.
- Document protocol-related decisions and limitations.

**Draft IRCv3 specifications must be opt-in.**

Any functionality based on draft IRCv3 specifications must be disabled by default and explicitly enabled through an appropriate configuration mechanism.

Clearly distinguish between finalised specifications, draft specifications and experimental extensions.

Do not silently enable draft functionality or assume that draft behaviour is universally supported.

`vue3-20261119` broke this rule. Its read-marker and redaction middlewares call `requestCap()` unconditionally, and reactions are used whenever the server allows the tag. Gate every draft in the middleware registry itself, so that no single middleware can forget.

Some drafts are already used by the current application, notably `draft/chathistory`. Switching them off by default would remove existing behaviour. List them, and ask in `questions.md` whether they keep their current default.

### IRCv3 functionality

Use the specifications in `docs-temp/ircv3-specifications/` as the authoritative and current list of IRCv3 capabilities, message tags, extensions and other features to review. Do not rely on a hard-coded list in this prompt, as it may become outdated. Cover every specification found there, and note its status (finalised, draft or experimental) in the plans.

Do not assume every feature is appropriate for immediate implementation. Prioritise based on usefulness, maturity, specification status and implementation requirements.

An earlier `labelled-response` experiment exists on `vue3-20250226-labelled-response` (section 0).

`vue3-20261119` has a modular IRCv3 middleware registry (`src/libs/ircv3/`), built on unmodified `irc-framework` 4.14. Review and port it, adding the opt-in gating above. It covers:

- `echo-message`, with optimistic sending reconciled by `msgid` and `label`;
- `labeled-response`;
- `standard-replies`;
- post-connect SASL;
- `bot-mode`, `utf8-only` with UTF-8-safe line splitting, and `draft/ICON`;
- read markers, replies, reactions, redaction, and netsplit/netjoin collapsing.

Known detail: `irc-framework` upper-cases ISUPPORT token names, so `draft/ICON` is stored as `DRAFT/ICON`.

## 10. IRC Framework Improvements

Create and maintain a separate record of suggested improvements to `irc-framework`.

The application modernisation may identify problems or missing functionality in the framework that affect client architecture, protocol support or performance.

Record suggestions relating to:

- Missing IRCv3 functionality.
- Protocol correctness.
- Performance.
- Memory consumption.
- Event handling.
- API design.
- Message parsing and serialisation.
- Connection and reconnection handling.
- Bugs and unexpected behaviour.
- Extensibility and maintainability.
- Reducing unnecessary browser polyfills.

Distinguish confirmed bugs and requirements from speculative improvements.

Where possible, reference the relevant IRC or IRCv3 specification.

Do not automatically make framework changes simply because an improvement has been identified.

If a v3.0 item is blocked by a missing `irc-framework` feature or bug, do not work around it silently. Record it, add a question to `questions.md` with the options, and continue with other work. Possible options include waiting for an upstream release, a temporary `yarn patch`, or a client-side workaround behind a clearly marked module.

The document should serve as a consolidated reference for future work on `irc-framework`.

Start from `plans2/irc-framework-improvements.md` on `vue3-20261119`, after checking each item against the current `irc-framework` release. It already records:

- nested `BATCH` handling dropping inner messages;
- `client.action()` and `client.ctcpRequest()` dropping message tags;
- CAP 3.2 modifier handling;
- features Kiwi had to implement itself (`standard-replies`, `labeled-response`, read markers, redaction);
- the browser bundle cost of lodash, core-js and the Node polyfills.

## 11. Testing Infrastructure

Modernise the testing infrastructure.

### Unit and component testing

Use Vitest to replace Jest and the existing testing infrastructure where appropriate. A switch to Vitest was already done twice: on `vue3-20260317-vitest`, and on `vue3-20261119`, whose `vitest.config.js` handles the `vue` alias with the template compiler, `.html` imports, the virtual locale modules and the build-time constants (section 0).

Things learnt while porting Jest tests to Vitest on `vue3-20261119`:

- Vitest does not support Jest's `(done)` callbacks: use `async` tests.
- `vi.mock()` factories for default exports must return `{ default: ... }`.

Use jsdom (or happy-dom) only for logic and simple components. Anything that depends on layout must run in a real browser, with Vitest browser mode or Playwright. This includes virtualised lists, scroll position, `ResizeObserver`, the Lexical editor's selection and caret, and theme CSS.

Establish a consistent approach to:

- Unit testing.
- Vue component testing.
- Application logic testing.
- IRC protocol testing.
- Message formatting.
- State management.
- Persistence.
- Plugin behaviour.
- Performance-sensitive algorithms.

Use appropriate coverage tooling.

Algorithmically complex functionality, particularly IRC formatting and serialisation, should receive comprehensive targeted tests during implementation.

### End-to-end testing

Introduce Playwright for end-to-end testing.

Use a lightweight local mock IRC WebSocket server to provide deterministic and repeatable test environments.

`vue3-20261119` has one: `tests/e2e/mock-irc-server.js`. It speaks RFC 1459 and IRCv3 capability negotiation and tags over `ws`, with configurable caps and ISUPPORT, and helpers to send messages and wait for commands. It also has a static server for `dist/` and a Playwright configuration. Start from them.

Lessons from those tests:

- Keep end-to-end tests fully offline: block external requests and intercept `static/config.json` in each test.
- Chromium blocks WebSocket connections from pages created with `page.route().fulfill()` (`ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`). Serve synthetic host pages, such as an embedding host page, from a real HTTP server on `127.0.0.1`.

Also run a smaller protocol suite against a real IRCv3 server, for example [Ergo](https://github.com/ergochat/ergo) in a container in CI. Ergo supports most IRCv3 specifications, including many drafts, so it catches cases where the mock server and the client share the same misreading of a specification. Use it for capability negotiation, SASL, `chathistory`, `labeled-response`, `batch` and the draft features behind their opt-in flags.

Cover critical user workflows, including:

- Connecting to IRC networks.
- Joining and switching channels.
- Sending and receiving messages.
- Message formatting.
- User interactions.
- Channel and network management.
- Embedded content.
- Plugin loading and module replacement.
- Responsive layouts.
- Embedded application mode.

Tests should be practical, reliable and maintainable.

Avoid unnecessarily running the entire test suite after every tiny implementation change. Run relevant targeted tests during development and the complete verification suite at the end of each plan.

## 12. Icons & Font Awesome

Modernise the application's icon infrastructure.

Move from Font Awesome 4.7 webfonts to the latest appropriate Font Awesome SVG icons.

Requirements:

- Use SVG icons.
- Avoid DOM scanning and runtime icon replacement.
- Prioritise consistency and rendering performance.
- Avoid unnecessary runtime dependencies.
- Include only icons actually required by the application where possible.
- Support icons supplied by plugins.
- Establish consistent sizing and usage conventions.

Investigate automatic build-time icon discovery so that unused icons do not unnecessarily increase bundle size.

This was already done twice for Font Awesome 7:

- `build-temp/build/plugins/webpack/import-icons.js` scans templates for `<svg-icon>` usages and generates the icon library, on top of `@fortawesome/fontawesome-svg-core`.
- `vue3-20261119` did it without `fontawesome-svg-core`:
  - a `<KiwiIcon>` component renders the SVG path directly;
  - `build/icons/generate-icons.js` writes per-icon deep imports (47 icons, 9.4 KiB gzip);
  - `kiwi.icons` is a plugin icon registry, where identical duplicate registrations do nothing and conflicting ones warn and keep the first;
  - the generated file is gitignored, which breaks `yarn lint` on a fresh clone (section 21).

Both need comment hints for icons chosen at runtime. Port the better of the two for the chosen build system, together with the plugin registry. Prefer a design that needs no hints, for example one where icons are imported explicitly.

## 13. UI, UX & Design Modernisation

Modernise the application's overall design and user experience.

The application should retain a familiar KiwiIRC identity without simply reproducing Discord, Slack or another existing chat application.

The goal is a distinctive, modern IRC client.

### Overall layout

Retain the recognisable three-pane KiwiIRC layout as the general foundation:

- Left: network and channel browser.
- Centre: chat, messages and input.
- Right: collapsible sidebar containing nicklists, user information, channel information and related functionality.

The layout can be substantially redesigned, but the familiar overall structure should remain recognisable.

The new state browser (left pane) must be user-collapsible on all screen sizes, including desktops, not only on mobile.

- Provide an obvious toggle control and a keyboard shortcut.
- Support a collapsed state (for example hidden or an icon-only rail) that still shows unread and highlight indicators where practical.
- Persist the user's choice, and respect embedded-mode configuration for the initial state.
- Keep focus management and ARIA state (`aria-expanded`, labelled controls) correct.
- Animate smoothly, respecting `prefers-reduced-motion`.

Improve typography, spacing, controls, visual hierarchy, accessibility and theming.

### Accessibility and screen readers

Improving accessibility and screen reader support is an explicit requirement, not polish. Target WCAG 2.2 AA.

- Use semantic landmarks (`header`, `nav`, `main`, `aside`) and correct headings, roles and accessible names.
- The message list must be a sensible live region or log. New messages are announced without flooding the user: configurable announcement of highlights, private messages and joins, and no duplicate announcements. Virtualisation must not break reading order, focus or screen reader navigation.
- The state browser (tree or list), nicklist, tabs, menus, dialogs and popovers must follow WAI-ARIA authoring practices, with full keyboard operation, roving tabindex where appropriate, focus trapping and restoration in modals, and visible focus indicators.
- Do not rely on colour alone: unread and highlight states and mIRC colours need non-colour cues, and text contrast must meet AA in every built-in theme.
- The Lexical IrcInput needs a proper accessible name, role and state, and its formatting toolbar and colour pickers must be keyboard and screen reader operable.
- Provide skip links, respect `prefers-reduced-motion` and `prefers-contrast`, support zoom and font scaling, and make touch targets adequately sized.
- Provide a keyboard shortcut system that is documented in the About page and avoids conflicts with screen readers and the host page.
- Test with axe (automated, in Playwright) and record manual screen reader checks (NVDA, VoiceOver) in the plans.

### Message layouts

Provide four unified message presentation styles:

**Modern**
- Grouped messages.
- Avatars and author information.
- Timestamps and mode indicators.
- Comfortable spacing.
- Contextual message actions.

**Compact**
- Dense, traditional IRC-style presentation.
- Efficient use of horizontal and vertical space.
- Clearly aligned nicknames and timestamps.
- Optional monospace presentation.

**Stream**
- Designed for narrow embedded layouts and high-velocity live chat.
- Compact inline author and message presentation.
- Efficient use of available width.
- High readability at narrow sizes.

**Bubbles**
- Conversational presentation.
- Distinct incoming and outgoing messages.
- Grouped messages from the same author.
- Particularly suitable for private conversations and mobile layouts.

All four layouts should share consistent underlying message functionality rather than becoming four independent implementations.

The current application has three layouts: Modern, Compact and Inline. Stream replaces Inline. Map users' saved layout setting to the new names (`inline` to `stream`), so that nobody silently falls back to the default layout after upgrading. (`vue3-20261119` plan 16 mapped `inline` to `compact`. Stream is the closer match.)

### CSS architecture

The existing CSS is a major source of technical debt and should be considered for substantial redesign or complete replacement.

There are problematic interactions where changing one component or style unexpectedly breaks another.

Do not treat the existing CSS as something that must be preserved.

Establish a clean, predictable and maintainable styling architecture.

Use modern SCSS and appropriate PostCSS tooling.

`vue3-20261119` (plans 09 to 11) has already moved from Less to Dart Sass, with a token schema and SCSS utilities in `src/styles/`. Every component style is unscoped SCSS, and element resets are scoped with `:where(.kiwi-wrap)`.

It found techniques that work down to Safari 14.1. Reuse them while that browser baseline stands:

- container size classes (`.kiwi-wrap--size-xs/sm/md/lg`, at 380, 560 and 900 px) set by a `ResizeObserver` in `src/composables/useLayout.js`, instead of `@container`;
- no `@layer`, which Safari before 15.4 ignores;
- no `:has()`;
- `:focus-visible` in its own rule, never grouped with `:hover` or `:focus`, because Safari before 15.4 drops the whole rule;
- `transition-duration: 0.01ms` rather than `transition: none` under `prefers-reduced-motion` wherever code waits for `transitionend`;
- drawers, modals and overlays confined inside `.kiwi-wrap` with `position: absolute`, never `position: fixed`, so that they stay inside an embedding page.

It also left temporary `--brand-*` and `--comp-*` aliases to keep unmigrated components styled. Remove those.

### CSS namespace and isolation

The `.kiwi-` naming convention must be retained.

Also retain appropriate existing utility and IRC formatting prefixes, including:

- `.kiwi-*`
- `.u-*`
- `.irc-fg-*`
- `.irc-bg-*`

This is particularly important because KiwiIRC can be embedded within other websites and applications.

Application styles must not unintentionally affect the surrounding host page, and host page styles must not unintentionally affect KiwiIRC.

Avoid broad selectors, unnecessary specificity, global style leakage and unpredictable inheritance.

Keep component styles unscoped where appropriate to preserve plugin and theme customisation capabilities.

Consider additional isolation approaches where beneficial, but do not assume Shadow DOM is automatically the correct solution.

### Design system and themes

Establish a coherent semantic design token system.

Rebuild the built-in themes rather than simply carrying forward the existing CSS.

The intended built-in theme collection is:

**Nine classic themes:**
- Default
- Dark
- Coffee
- GrayFox
- Nightswatch
- Osprey
- Radioactive
- Sky
- Elite

**Three additional themes:**
- Midnight
- Nordic
- High Contrast

The themes should share a consistent underlying design system while retaining their individual visual identities.

Specific requirements:

- Nightswatch should have a genuinely very dark, almost black canvas, dark grey highlights and muted, readable accent colours.
- Radioactive should retain its distinctive CRT-inspired green aesthetic.
- Midnight should provide a modern deep-navy dark theme.
- Nordic should provide a modern cool-slate light theme.
- High Contrast should prioritise accessibility and strong contrast.

Theme files should be human-readable and straightforward for users and administrators to customise.

Themes, or the theme API, must be able to control whether Embedly renders in dark or light mode. Each theme declares its colour scheme (for example light or dark, with an optional explicit Embedly override), which is passed to Embedly embeds and sets CSS `color-scheme`. Embeds must update when the theme changes at runtime, and runtime custom themes and plugins must be able to set it.

Preserve runtime custom theme loading.

Existing third-party themes will not work with the new token system, because there is no backwards compatibility with old themes. Document this in the theme guide, with a table mapping the old CSS selectors and variables to the new tokens, so that theme authors can port their themes.

### Generated theme files

If theme files are generated by a build step, the generated output must also be committed into `static` so users can easily download a theme as a template for editing.

- Generation must be deterministic and idempotent: stable ordering, formatting and line endings, and no timestamps, build hashes or other volatile content.
- Only write a theme file when its content has actually changed. Compare against the existing file and skip the write, so that theme files do not change in every commit and file modification times are preserved.
- Add a check (for example in `yarn lint` or CI) that fails if committed generated themes are out of date.
- `vue3-20261119` already has a generator that meets the first two points: `scripts/build-themes.js` with a theme builder in `src/styles/themes/_builder.scss`. It compiles the 12 themes from SCSS maps into commented, unminified `static/themes/<name>/theme.css`, writing a file only when it changes. Reuse it. Its themes claim WCAG AA contrast (AAA for High Contrast), but no test checks that: add one.
- Generated themes should be human-readable and documented as templates, including comments describing the design tokens.

## 14. Responsive Design & Embedded Applications

The application must work well across:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile devices.
- Embedded application environments.

Do not assume KiwiIRC always occupies an entire browser window.

Layouts must adapt to their available space.

Consider different container sizes rather than relying solely on viewport dimensions.

### RTL language support

Improve support for right-to-left languages (Arabic, Hebrew, Persian and others) where possible.

- Use CSS logical properties (inline and block start and end) instead of left and right throughout the new CSS.
- Support `dir` on the root and per message, with automatic direction detection (`dir="auto"` or `<bdi>`) for message text, nicknames, topics and the input. Mixed LTR and RTL content, such as nicks, URLs and code blocks inside RTL text, must render correctly.
- The Lexical IrcInput must handle RTL and bidirectional text, caret movement and IRC formatting.
- Mirror the layout in RTL UI locales (panes, sidebar, icons that imply direction, scroll and resize handles), and make all four message layouts work in RTL.
- Include RTL in the tests (Playwright and visual checks).

### Embedded mode

Provide first-class support for embedding KiwiIRC into other applications.

A key example is a fixed-channel chat panel alongside a video player.

Embedded mode should support:

- Custom mount targets.
- Optional automatic mounting.
- Host-controlled mounting and unmounting.
- Configurable visibility of the network browser.
- Configurable header presentation.
- Configurable sidebar visibility.
- Fixed-channel operation.
- Optional channel-switching restrictions.
- Configurable asset locations.
- Appropriate responsive message layouts.

The embedded application must not interfere with the host application's CSS, global state, document title, favicon, keyboard shortcuts or other global browser behaviour unnecessarily.

### Fixed-channel behaviour

When configured for a fixed channel:

- Automatically join and maintain the configured channel.
- Prevent unintended switching to other buffers when switching is disabled.
- Handle server notices and connection errors appropriately.
- Preserve useful user interactions within the permitted interface.
- Avoid exposing navigation that cannot be used.

The application should support a clean mounting and unmounting lifecycle, including when embedded inside another Vue 3 application.

Multiple application instances and their interactions with global state should be considered carefully.

`vue3-20261119` (plan 11) implemented most of this. Review it and port it:

- `layout` configuration: `mode`, `mountTarget`, `autoMount`, `assetBaseUrl`, `showStateBrowser`, `showHeader`, `showSidebar`, `allowChannelSwitch`, `fixedChannel`, `defaultMessageLayout`;
- `createKiwiApp()`, `kiwi.mount()` and `kiwi.unmount()` in `src/embed.js`;
- `docs/embedding.md`.

In embedded mode it turns off the document title, the favicon badge and the `beforeunload` handler, and scopes keyboard shortcuts to `.kiwi-wrap`. In full mode it still sends QUIT from a `window` `unload` listener, which Chromium now restricts. Use `pagehide` instead.

It kept a single global state, so a second instance on the same page would share state. Fixed-channel locking is spread over several files (`state.js`, `InputHandler.js`, `IrcClient.js`, `MessageList.vue`, `UserBox.vue`, `ContainerHeader.vue`). Consider centralising it.

### Use as a module in other Vue 3 projects (optional)

If practical, KiwiIRC should also be usable as an importable module (a library build) that can be integrated into another Vue 3 project, in addition to the standalone and embedded builds. This is a nice-to-have, not a hard requirement. Do not compromise the main architecture for it, but design with it in mind where this is cheap.

- Investigate exposing a root component and or a `createKiwi()` style factory that can be installed as a Vue plugin or mounted by the host, with config passed in as props or options, and events or a composable API for the host to interact with.
- Share the host's Vue instance (Vue as a peer dependency) and avoid global side effects, with instance-scoped state, plugin registry and CSS.
- Provide ESM builds, with CSS handling and lazy-loaded chunks that work when bundled by the host, and an appropriate `exports` map in `package.json`.
- Consider how plugins, themes and asset locations work in this mode.
- If implemented, document it and add a test or example host project. If it is not feasible, record why in `revisit-decisions.md`.

### Browser support

Target commonly used browsers from approximately the last six years.

The intended minimum support is:

- Chrome 88+
- Edge 88+
- Firefox 85+
- Safari 14.1+
- iOS Safari 14.5+

Do not retain IE11, Legacy Edge or old iOS compatibility workarounds.

Pay particular attention to Safari compatibility, especially older supported Safari versions.

This baseline conflicts with several features this prompt asks for or implies. Resolve each one explicitly, and record the decision in `revisit-decisions.md`:

| Feature | Needed for | Minimum versions | With the baseline above |
|---|---|---|---|
| Import maps | ES module plugins sharing Kiwi's Vue (section 5) | Chrome 89, Firefox 108, Safari 16.4 | Needs `es-module-shims`, or a plugin loading design without import maps |
| Container size queries | Layouts based on container size (this section) | Chrome 105, Firefox 110, Safari 16 | Needs a `ResizeObserver` fallback. `vue3-20261119` shows a working one (section 13) |
| `<dialog>`, `inert` | Accessible modals and focus trapping (section 13) | Safari 15.4 and 15.5, Firefox 98 and 112 | Needs polyfills or a custom focus trap |
| ES2022 syntax | Section 19 | Safari 15 and later for parts of it | Must be transpiled by the build targets |

Also check the minimum versions of Lexical, virtua and the other runtime dependencies.

If the cost of supporting the baseline is high, propose a higher one in `questions.md` instead. For example, Chrome and Edge 111, Firefox 112, and Safari and iOS Safari 16.4 (all from spring 2023) cover every feature in the table without polyfills.

Ensure responsive and embedded layouts behave correctly on the supported browser range.

## 15. MediaViewer Redesign

The MediaViewer should receive a substantial redesign.

It should provide a flexible media viewing experience that integrates naturally with the rest of the application.

### Required functionality

**Resizable split layout**

- Allow users to resize the MediaViewer relative to the chat interface.
- Support intuitive resizing interactions.
- Handle mouse and touch input.
- Respect sensible minimum and maximum dimensions.
- Work in constrained embedded layouts.
- Consider persisting user preferences.

**Popout and floating window**

- Allow the MediaViewer to be detached from its normal layout.
- Support a movable floating presentation.
- Allow users to reposition the viewer.
- Allow the viewer to return to its original layout.
- Preserve the current media and viewing state when changing presentation.
- Prevent the floating viewer from becoming inaccessible outside the application viewport.

Avoid unnecessary media reloads or destruction of active media when changing layouts.

Consider memory management and cleanup when media is closed.

## 16. Configuration Architecture

The existing configuration structure should be considered for redesign.

Do not assume its current format, hierarchy or naming conventions are worth preserving.

Investigate how configuration is currently used throughout the application, including:

- Application startup.
- Network and server configuration.
- User preferences.
- UI customisation.
- Plugin configuration.
- Runtime configuration.
- Embedded application configuration.
- Feature flags and experimental functionality.
- Persistence settings.

Establish a cleaner and more consistent configuration architecture.

Consider clear separation between:

- Application defaults.
- Deployment or server-provided configuration.
- User preferences.
- Per-network settings.
- Per-buffer settings.
- Plugin configuration.
- Runtime state.

Requirements:

- Predictable configuration structure.
- Sensible defaults.
- Consistent validation.
- Extensibility.
- Clear ownership.
- Support for embedded deployments.
- Appropriate plugin integration.
- Explicit opt-in handling for draft IRCv3 features.

Backwards compatibility with the existing configuration format is not a requirement unless a specific external integration makes it necessary.

## 17. Persistence & Local Storage

Reconsider the existing persistence architecture.

The current approach tightly couples global settings, network definitions, connection information, buffer settings and message history.

This makes independent persistence and embedded or stateless deployments unnecessarily difficult.

Redesign persistence so different categories of information can be saved independently.

Consider independently configurable persistence for:

- Global user settings.
- Saved networks.
- Network-specific settings.
- Buffer-specific settings.
- Optional recent message previews.

Requirements:

- Avoid saving unnecessary data.
- Avoid expensive deep watchers and unnecessary serialisation.
- Support independently configurable persistence scopes.
- Support deployments where networks are supplied externally.
- Support embedded and fixed-channel configurations.
- Ensure per-network and per-buffer settings are associated with the correct IRC network and buffer.
- Handle IRC case-insensitive naming appropriately.
- Apply stored settings correctly when network information becomes available.
- Keep persistence separate from transient runtime state.
- Version the stored format, so that later changes can migrate it.

`vue3-20261119` (plan 06) already implemented much of this in `src/libs/StatePersistence.js` and `src/libs/storage/Local.js`. Review it and port it:

- separate records `<prefix>:global`, `:networks`, `:netsettings:<netKey>` and `:bufsettings:<netKey>`;
- independent `storage.save*` switches;
- per-network and per-buffer settings keyed by the `005 NETWORK` name, falling back to the server name until `005` arrives, and applied when it does;
- debounced writes triggered by explicit change events, with no deep watcher;
- guards against `QuotaExceededError` and `SecurityError`.

Two lessons from it:

- **Event-driven saving only works if every change goes through a function that emits the event.** Components that edit network settings with `v-model` directly no longer triggered a save. Make the stored objects impossible to change any other way, for example frozen in development builds.
- It folds buffer names with `toLowerCase()`, not with the network's `CASEMAPPING` (see section 3).

### Existing users' stored data

Backwards compatibility of the configuration format is not required. Users' data in `localStorage` is different. Users who upgrade must not silently lose their saved networks, passwords and settings.

- Provide a one-time import of the current stored state into the new format, run on first start, and keep the old data until the import has succeeded.
- If some data cannot be imported, tell the user what was lost, rather than failing silently.
- If the maintainer decides against an import, record that decision in `questions.md` and state it in the release notes.
- `vue3-20261119` has a one-way migration from the old `kiwi-state` record that can serve as the starting point.

Saved passwords (server, SASL, NickServ, bouncer) are stored in plain text in `localStorage` today. Decide, and document, what is stored, whether the user can opt out of storing it, and how this interacts with embedded deployments.

## 18. User-Requested Functionality & Existing Pain Points

The modernisation must address the following recurring user experience problems.

These should be considered explicit requirements rather than optional polish.

### Ignore management

Introduce a persistent, manageable ignore system.

Support appropriate IRC hostmask matching and account-based matching.

Ignore rules should survive quitting, parting, reconnecting and nickname changes.

Provide a dedicated management interface in Settings.

Ignored users should not automatically open private-message buffers. Apply ignore rules before creating query buffers.

`vue3-20261119` has `src/libs/IgnoreManager.js`. It provides:

- persistent ignores per network and global;
- matching on `nick!ident@host` wildcards and `$a:account`;
- query buffers suppressed for ignored users, with one rate-limited note in the server buffer;
- extended `/ignore` and `/unignore` commands.

The Settings interface and the `UserBox` toggle were not done: the toggle still sets a session-only flag.

### Channel parting behaviour

Fix cases where leaving busy channels causes messages arriving during the part operation to recreate or reopen buffers.

Parting behaviour should be reliable even when messages are still arriving.

`vue3-20261119` added a `partingBuffers` guard on the network. It drops events for a channel being parted until our own PART is confirmed, or a 10-second timeout passes. Start from it.

### Network disconnection

Provide an explicit Disconnect action in appropriate network interfaces.

Disconnecting should send QUIT, pause automatic reconnection and retain the network and buffer configuration for later reconnection.

### About KiwiIRC

Provide a dedicated About page or tab containing:

- Application version.
- Build information, including build date and Git commit SHA (injected at build time).
- Copyable commit hash.
- Licence information.
- Credits, thanks and acknowledgements, including third-party libraries.
- Active IRCv3 capabilities.
- Keyboard shortcut help, generated from the shortcut registry so it stays accurate and includes plugin-registered shortcuts. Also reachable via a shortcut such as `?`.

### Startup screens

Make all startup screens consistent in appearance, behaviour and responsive design.

This includes:

- Welcome.
- Custom Server.
- KiwiBNC.
- ZNC Login.
- Personal.

### Buffer export and clipboard

Provide reliable multi-message copying without relying on deprecated `document.execCommand`.

Support exporting a complete buffer as a human-readable `.txt` file.

### CAPTCHA support

Handle CAPTCHA requirements during initial connections and reconnections.

Ensure tokens and CAPTCHA widgets are correctly reset and cleaned up.

### Message navigation

Provide a floating Scroll to Bottom control when the user is reading older messages.

Show an appropriate unread message count.

### SASL

Support appropriate IRCv3 SASL authentication functionality, including post-connect authentication where supported.

Expose relevant functionality through the UI and network settings.

### Font size

Provide a user-adjustable font size setting.

Ensure it works consistently across all four message layouts and responsive modes.

### Mobile usability

Ensure that no important buttons or controls become inaccessible or overflow their containers on mobile.

Use appropriate responsive layouts, wrapping, scrollable tabs and overflow menus.

## 19. Documentation & Coding Standards

### Language

Use modern JavaScript (ES2022 or newer).

Do not migrate the project to TypeScript.

Use British English consistently for:

- Variable names.
- Function names.
- Class names.
- Comments.
- Documentation.
- JSDoc descriptions.
- User-facing text where appropriate.

Examples include `initialise`, `colour`, `behaviour`, `optimise` and `organisation`.

User-facing strings come from `src/res/locales/app.dev.po`, the Crowdin source catalogue (see section 25). Crowdin uses its English text as the source. Editing existing source text, even only to change the spelling, flags or invalidates that string's translations in every language.

- Write new strings in British English.
- Do not reword existing strings only for spelling.
- Change an existing string only when its meaning or wording needs to change anyway.

`app.en-US.po` already exists, so US spellings can be provided there.

Preserve external API names, protocol terminology and third-party identifiers where changing them would cause compatibility problems.

### Coding conventions

Follow the project's established formatting conventions and maintain consistent enforcement through its linting tools.

The intended conventions include:

- Four-space indentation.
- Single quotes.
- Semicolons.
- LF line endings.
- Trailing newline.
- No trailing whitespace.
- Multiline trailing commas in arrays and objects where appropriate.
- Consistent function formatting.
- No unnecessary CSS specificity.
- No `!important` in CSS or SCSS.

Maintain appropriate ESLint and Stylelint rules, including accessibility and Vue-related rules.

Do not weaken linting rules simply to make migrations easier.

`vue3-20261119` did exactly that: a "legacy override" block in `eslint.config.mjs` turned off `no-useless-assignment` (47 places) and some Vue and accessibility rules until the components were rewritten. Fix the code instead. If a rule truly must be relaxed temporarily, do it with a comment on each line that references a plan.

### JSDoc

Use JSDoc where appropriate, particularly for:

- Public module APIs.
- Exported functions and classes.
- Complex parameters and return values.
- Important data structures.
- State-management interfaces.
- Plugin interfaces.
- Complex asynchronous behaviour.
- IRC protocol and formatting utilities.

JSDoc should explain intent, contracts and behaviour rather than repeat the implementation.

### GitHub configuration (`.github`)

Update and improve everything in `.github` to match the new tooling and workflow.

- Workflows: update to the current Yarn (Corepack) and supported Node LTS versions and the latest action versions (pinned appropriately, with least-privilege `permissions`). Run lint, unit tests, build and Playwright end-to-end tests, with caching, concurrency control, and artefact upload for build output, coverage, bundle-size reports and Playwright traces.
- Remove workflows and steps that only existed for Webpack, Vue CLI or other retired tooling.
- Add checks for committed generated themes being up to date and for bundle-size budgets.
- Review release and deployment workflows (including build info such as version and commit SHA used by the About page).
- Update issue templates, the pull request template, contributing guidelines, security policy, code owners and Dependabot or Renovate configuration as appropriate.
- Consider further improvements, such as CodeQL or dependency review, and labelling and stale-issue automation.

### Documentation

User-facing and administrator documentation must be created, not only developer notes. Keep it in the repository (for example a `docs` directory), written in British English, accurate for the new architecture, and updated alongside the code. At minimum:

- **Hosting KiwiIRC:** building and serving static files, web server examples (nginx, Apache, Caddy and similar), WebSocket and IRC gateway setup (such as KiwiIRC webircgateway), reverse proxy and HTTPS, caching and compression recommendations, asset locations, Docker if applicable, upgrading, and embedding in other sites.
- **Configuring KiwiIRC:** a complete reference of the configuration architecture (defaults, deployment config, user preferences, per-network and per-buffer settings, plugin configuration, embedded and fixed-channel options, persistence scopes, draft IRCv3 opt-in flags), with examples, validation behaviour, and a list of themes and how to create or customise one.
- **Creating plugins:** a plugin development guide and a full API reference, covering:
  - **Single-file plugins:** a plugin as a single HTML or JS file that can be dropped in and loaded at runtime without a build step, including how it accesses the public API, Vue (with runtime template compilation, see section 5) and `kiwi.require`, with complete working examples.
  - **Bundled plugins:** plugins built with their own build tooling (a Vite or other starter template), how to externalise shared modules such as Vue and Kiwi, module replacement, development workflow, hot reload where possible, testing, versioning and distribution.
  - Lifecycle, settings, styling, theming, accessibility expectations, security considerations, the migration table from the old plugin API, and example plugins.
- Contributor documentation: development setup (Corepack, Yarn, Node LTS), build, testing, linting, architecture overview, and coding conventions.

Document significant architectural changes and decisions.

Keep development instructions, build instructions, testing instructions and subsystem documentation accurate.

## 20. Persistent Planning Files & Cross-Plan Memory

Create and maintain the following files inside `plans`.

These files are mandatory because each implementation plan will be executed in a clean context without access to previous conversation history.

### plan-memory.md

A persistent working memory for the entire modernisation project.

Maintain:

- Overall project objectives.
- Current architectural direction.
- Completed phases.
- Work in progress.
- Important investigation findings.
- Established conventions.
- Important dependencies and relationships.
- Outstanding tasks.
- Known problems and limitations.
- References to relevant plans and documentation.

Keep it concise, structured and useful.

Update it whenever meaningful progress is made or important information is discovered.

Do not turn it into a dumping ground for implementation details that belong in individual plans.

- Keep it under about 100 lines. Every session reads it in full. `vue3-20261119`'s copy grew to 226 lines of per-plan detail, including bundle sizes repeated after every plan.
- Move finished plans' handoff notes into the plans themselves, and keep only what later plans need.
- Before recording a commit SHA, check that it exists (`git cat-file -e <sha>`). After a rebase, update the SHAs. `vue3-20261119`'s memory cites commits that are not in its history, and "(this commit)" placeholders.

### revisit-decisions.md

A central record of decisions that may need to be revisited or evaluated later.

Record decisions where:

- Multiple reasonable approaches exist.
- A decision relies on an unverified assumption.
- An implementation involves a compromise.
- A temporary solution has been introduced.
- A decision has significant long-term implications.
- New information might justify a different approach.

For each entry, record:

- The decision or current approach.
- Why it was chosen.
- Alternatives considered.
- Known disadvantages and trade-offs.
- What might justify revisiting it.
- Related plans or implementation areas.

Do not record every minor implementation choice.

At the end of the modernisation, systematically review the document and evaluate each outstanding decision.

### irc-framework-improvements.md

A central collection of suggested improvements to `irc-framework`.

Record identified issues and proposed improvements relating to:

- Missing IRCv3 functionality.
- Protocol correctness.
- Performance.
- Memory consumption.
- Event handling.
- API design.
- Message parsing and serialisation.
- Connection and reconnection handling.
- Bugs and unexpected behaviour.
- Extensibility and maintainability.
- Browser compatibility and unnecessary polyfills.

For each suggestion, include:

- Description of the problem or missing functionality.
- Why it matters.
- Proposed improvement.
- Relevant specification, where applicable.
- Type of improvement.
- Potential impact on existing consumers.
- Suggested testing.
- Related application code or investigation references.

Distinguish confirmed bugs and requirements from speculative improvements.

Do not automatically make changes to `irc-framework` simply because an improvement has been identified. Record recommendations and consider implementation separately.

### questions.md

Questions for the maintainer, which do not block the work (see "Implementation principles" in section 2). Each entry records:

- the question;
- the options;
- your recommendation;
- the option currently applied;
- the maintainer's answer, once given.

When an answer differs from the option applied, schedule the change in the relevant plan.

### Other planning files

- `codebase-map.md` and `requirements/<area>.md`, written in the map stage (section 2).
- `outline.md`, written in the outline stage (section 2).

### Plan file template

Every plan file starts with the same header, so that a clean context can tell its state at a glance:

```markdown
status: not-started | in-progress | done | blocked
release: v3.0 | v3.x
depends-on: <plan files>
last-updated: <date and commit SHA>
next-step: <one line>
```

The body then covers the items listed under "Planning requirements" in section 2.

The plans in `vue3-20261119`'s `plans2/` are a good model for the body. Each one has:

- a goal and architecture paragraph;
- the global constraints repeated;
- a "Review Focus" list of the points most likely to go wrong;
- tasks that list the files to create, change and delete, and the interfaces each task consumes and produces;
- one verification gate at the end.

They stay between 70 and 130 lines. Keep that size, but end each plan in several commits (section 2).

### Requirements for every planning and implementation run

At the beginning of each run:

1. Read `plan-memory.md`.
2. Read `revisit-decisions.md`.
3. Read `questions.md`, and apply any new answers.
4. Read `irc-framework-improvements.md` when relevant.
5. Read the specific plan being worked on.
6. Inspect the current code rather than assuming previous notes are still accurate.

At the end of each run:

1. Update `plan-memory.md`.
2. Record new decisions worth revisiting.
3. Record newly identified `irc-framework` improvements.
4. Update the relevant implementation plan.
5. Clearly identify unfinished work and the next logical steps.

These files are persistent project documentation, not optional notes.

## 21. Verification & Quality Assurance

Each implementation plan should have a clear completion and verification stage.

Use the project's linting, unit testing, build and end-to-end testing infrastructure.

The intended verification gate includes:

- `yarn lint`, which must pass on a fresh clone, before any build or test has run. On `vue3-20261119` it failed there, because the gitignored generated icon file did not exist yet. CI hid it by running the tests first. Either commit generated sources, or generate them in a `prepare` or `pre*` script that every entry point runs.
- `yarn test:unit` (keep this script name when moving from `vue-cli-service test:unit` to Vitest)
- `yarn build`
- Relevant Playwright end-to-end tests, including automated accessibility (axe) checks.
- The protocol suite against a real IRCv3 server (section 11), when protocol code changed.
- Generated theme up-to-date check and bundle-size budget check.
- The benchmark harness (section 7), when the plan touches state, rendering or the message list, compared with the previous results.

Run targeted tests during development where appropriate, particularly for complex algorithms.

Avoid repetitive full test runs after trivial changes.

At the end of each plan, run the relevant complete verification gate and resolve failures before considering the plan complete.

The final modernisation should include a holistic review of:

- Accessibility.
- Keyboard navigation.
- Responsive behaviour.
- All built-in themes.
- All four message layouts.
- Embedded mode.
- Plugin compatibility.
- IRC protocol correctness.
- RTL support.
- Startup performance on slow connections, and the splash screen.
- Documentation completeness and accuracy.
- Memory and performance.
- Bundle size.
- Application stability.

Establish performance and bundle-size baselines early and compare the finished application against them.

## 22. Final Expectations & Acceptance Criteria

The modernisation should ultimately deliver:

1. A substantially recreated and modernised KiwiIRC application.
2. A clean Vue 3 architecture using the Composition API.
3. A properly investigated build architecture, preferably Vite and ESM if plugin requirements can be satisfied.
4. Preserved plugin functionality (with an improved, documented API) and reliable module replacement.
5. Updated and rationalised dependencies.
6. A thoroughly reconsidered state architecture, including `state.js`.
7. A redesigned CSS and theming system retaining the `.kiwi-` namespace.
8. Twelve rebuilt built-in themes.
9. Four unified message layouts: modern, compact, stream and bubbles.
10. A performant, virtualised MessageList and Nicklist.
11. Reliable preservation of embedded media state.
12. A new Lexical-based IRC input with flat IRC-oriented rich-text handling.
13. Efficient and thoroughly tested HTML-to-IRC conversion.
14. Modern Font Awesome SVG integration.
15. Modernised testing using Vitest and Playwright.
16. An extensible IRCv3 architecture.
17. Opt-in handling of draft IRCv3 specifications.
18. A maintained collection of suggested `irc-framework` improvements.
19. A redesigned configuration architecture.
20. Decoupled and configurable persistence.
21. First-class embedded and fixed-channel operation.
22. A redesigned MediaViewer with resizing and popout functionality.
23. Resolution of the identified recurring user experience problems.
24. Improved accessibility and mobile usability.
25. Reduced technical debt and improved long-term maintainability.
26. Sensible bundle sizes and efficient application loading.
27. A codebase ready for continued development over the next decade.
28. `@vue/cli-service`, the Vue CLI toolchain and `src/thirdparty` removed.
29. Yarn pinned via Corepack, Node LTS only, modernised ESLint and Stylelint, and updated `.github` configuration.
30. Optimised startup on slow connections, including an inline loading splash screen.
31. Accessibility targeting WCAG 2.2 AA with screen reader support, and improved RTL support.
32. A user-collapsible state browser on all screen sizes.
33. An About page with build info, credits and keyboard shortcut help.
34. Inline code block support in both the editor and message list.
35. Theme control over Embedly dark mode, and committed, stable generated theme files in `static`.
36. Complete hosting, configuration and plugin (single-file and bundled) documentation.
37. Optionally, use as an importable module in other Vue 3 projects.
38. Further improvements identified during the work, recorded in the plans.
39. Vue 3 throughout, with no `@vue/compat`, and a regression test for each of the "Known Vue 3 pitfalls" in section 3.
40. Reference plugins ported to the new plugin API and passing their tests (section 5).
41. Existing users' saved networks and settings imported on upgrade, or the decision not to import them documented (section 17).
42. The security requirements in section 24 met and documented.
43. The internationalisation requirements in section 25 met, with no hard-coded user-facing strings.
44. Measured performance targets met against the baselines (section 7).
45. `build-temp/` and `docs-temp/` removed.
46. Every requirement classified v3.0 met. v3.x items are recorded in the plans, with their design hooks in place.
47. Every reusable part of `vue3-20261119` listed in section 0 either ported, or replaced with the reason recorded in the plans. None of its "do not repeat" items present.

## 23. Working Principles

Throughout the project:

- Prioritise correctness, maintainability and performance.
- Research uncertain technical decisions before committing to an approach.
- Do not introduce unnecessary complexity.
- Do not sacrifice architectural quality for implementation speed.
- Do not preserve existing implementations simply because they already exist.
- Do not introduce backwards-compatibility layers without a genuine requirement.
- Do not make sweeping changes without a clear plan.
- Do not ignore external integration requirements.
- Do not silently make significant design decisions where clarification is needed.
- Keep plans and persistent project documentation accurate.
- Consider the long-term consequences of architectural decisions.

The plans should describe the intended outcomes and requirements without unnecessarily prescribing implementation details. Investigate alternatives and select appropriate solutions based on the actual application and its constraints.

Leave minor visual refinements, implementation-level decomposition and other low-impact decisions to the implementation process, provided they remain consistent with the overall design direction and quality requirements.

## 24. Security

KiwiIRC renders text written by strangers and is often embedded in other sites, so security is a design requirement, not a final review step.

- **Message rendering:** everything that comes from IRC must be escaped before it reaches `v-html` or `innerHTML`. That includes messages, nicks, topics, CTCP replies, real names and `away` messages. Add tests with hostile payloads (HTML, `javascript:` and `data:` URLs, formatting codes around markup, very long input). Consider making rendering work under Trusted Types.
- **Links:** only turn `http`, `https`, `irc` and `ircs` URLs into links, and other schemes only if they are explicitly allowed. External links open with `rel="noopener noreferrer"`.
- **Embedded content and media:**
  - Embedly and other iframes use `sandbox` and an appropriate `referrerpolicy`.
  - Loading third-party content reveals the user's IP address to that party. Make automatic previews a user setting, with a sensible deployment default.
- **Embedded mode:**
  - Check `event.origin` on every `postMessage` received.
  - Never send with a `*` target origin.
  - Do not expose more of the application to the host page than the documented API.
- **Content Security Policy:**
  - Document a recommended CSP, and make the default build work under it.
  - The inline splash screen must work with a hash or nonce rather than `'unsafe-inline'`.
  - `'unsafe-eval'` is needed only when string-template plugins are used (section 5).
- **Plugins:** plugins run with full access to the page. Document this trust model, and make sure plugins are only loaded from the deployment's configuration, never from user input or URL parameters.
- **Stored secrets:** see section 17.
- **Dependencies:** run a dependency audit in CI (see `.github` in section 19).

## 25. Internationalisation

- Every user-facing string goes through i18n. Add no hard-coded strings in templates or scripts. Add a check (a test or lint rule) that every key used exists in `app.dev.po`, and report keys that are no longer used.
- Add new keys only to `app.dev.po`. Never edit the translated `app.*.po` files by hand: Crowdin manages them. Keep the existing key style. See section 19 for the wording of English source strings.
- Use i18next plurals and interpolation, never string concatenation, so that word order and plural forms work in every language.
- Format dates, times, numbers and relative times with `Intl`, following the active locale.
- Load only the active locale (section 7). Set `dir` from the locale (section 14).
- Keep a way for plugins to add their own translations, in the new plugin API.

**The objective is not simply to modernise the existing application. Treat this as an opportunity to substantially recreate KiwiIRC, remove historical technical debt and establish a clean, performant and extensible foundation for its future.**