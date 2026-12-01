# Kiwi IRC v3

## 0. How to Use This Prompt

This prompt is the specification for Kiwi IRC v3. It is written to save you time.

- **Section 2 records decisions that are already made.** Do not research alternatives to them, compare options or reopen them. If implementation shows that a decision cannot work, write the evidence in `plans/questions.md`, continue with the rest, and let the maintainer decide.
- **Section 3 lists existing code that already solves parts of this work.** Port it and adapt it. Do not redesign those parts from nothing.
- **Section 4 lists known facts and traps.** They have been verified. Apply them without re-testing them.
- **Investigate only what a plan needs.** The map stage (section 5) is the only broad read of the codebase. After it, each agent reads only the files its plan changes, and the sources listed for it in section 3.
- The prompt is not exhaustive. Propose further improvements in the plans:
  - implement those that are clearly beneficial and consistent with section 2;
  - put larger or uncertain ones in `questions.md`.

## 1. Goal and Scope

Rebuild Kiwi IRC into a clean, modern, high-performance and extensible Vue 3 application that can serve the next decade of web IRC.

**Preserve:**

- the application's functionality and the user experience people rely on;
- everything plugins can do today (section 6.2);
- users' stored data.

**No need to preserve:** the internal architecture, the CSS, the themes or the configuration format. Existing code is a reference for behaviour, not a blueprint.

The application must stay recognisable to existing users: three panes, with the state browser on the left, messages and input in the centre, and a collapsible sidebar on the right.

### v3.0, the release this work delivers

- Vue 3 throughout, on the build in section 2.
- Plugin API v3, with module and component replacement, and three ported reference plugins.
- The state architecture in section 2.
- Virtualised message list, nicklist and channel list, with embedded media preserved.
- The Lexical input, including code blocks.
- The new CSS architecture and all 12 built-in themes.
- The Modern, Compact and Stream message layouts.
- Persistence scopes, and the import of users' existing stored data.
- The IRCv3 protocol layer in section 6.5. Draft features stay behind their opt-in flags.
- Every pain point in section 6.8.
- Accessibility: landmarks, keyboard operation, the message list as a log, axe clean.
- RTL basics: logical properties, and `dir="auto"` on user text.
- The loading splash screen, and the performance budgets in section 7.
- Security (section 8), internationalisation (section 9), documentation (section 12).

### v3.x, follow-up releases

Design v3.0 so that these can be added without rework:

- the Bubbles layout;
- the MediaViewer pop-out window;
- user interface for draft IRCv3 features beyond read markers;
- use as an importable module in other Vue 3 projects;
- full RTL mirroring;
- a full WCAG 2.2 AA audit.

**v3.0 is done** when every v3.0 item meets its requirements and the verification gate in section 13 passes.

## 2. Decisions

These are final for this work. Only the maintainer changes this section.

| Area | Decision |
|---|---|
| Starting point | This branch: upstream `master` (Vue 2.7, Vue CLI, Jest, Yarn 1, Font Awesome 4), plus `build-temp/` and `docs-temp/`. Delete both folders at the end. |
| Language | JavaScript, ES2022, no TypeScript. JSDoc on public APIs, data structures and protocol utilities. |
| Vue | Vue 3.5. No `@vue/compat`. `<script setup>` for every new or rewritten component. No global mixins and no `$state` global property in new code. |
| Vue 3 migration | Six phases, each ending with its tests passing, ported from the plans listed in section 3: 1. toolchain and dependencies; 2. core state and persistence; 3. plugin API, sidebar state and utility components; 4. entry point, directives, mixins and i18n; 5. all components; 6. build, plugin exports and full verification. |
| Build | Vite, with native ES modules for the application. Yarn (latest stable), pinned with `packageManager` and its hash, used through Corepack. Node: supported LTS releases only. Before removing webpack, demonstrate the four plugin checks listed under Build in section 6.2. If one cannot be made to work, use the webpack setup in `build-temp/` instead, and record why in `revisit-decisions.md`. |
| Browser baseline | Chrome and Edge 88, Firefox 85, Safari 14.1, iOS Safari 14.5. No IE 11 or legacy Edge workarounds. Section 4 lists the techniques this baseline requires. |
| State | **Messages:** outside reactivity, `markRaw`, in a per-buffer `shallowReactive` array or ring buffer with a reactive version counter. **Networks, buffers and users:** plain data records in `Map`s, changed only through store functions. In development builds, nested records are frozen with `Object.freeze`, so an in-place change throws instead of silently not updating. **Nicks:** keys computed with the network's `CASEMAPPING`. **Scope:** state provided per application with `provide`/`inject`, not a global singleton. |
| Plugin API v3 | **Stable tier**, versioned with semver and covered by contract tests: registries (commands, message renderers, startup screens, settings panels, tabs, sidebar views, themes, icons), hooks (`beforeSend`, `onMessage` with a mutable payload, lifecycle) and named slots. **Escape hatch:** `kiwi.components.replace(name, component)`, resolved at render time through a component registry, and `kiwi.services.replace(name, impl)` for a closed list of services. Modules are internal unless a reference plugin or a documented extension point needs them. |
| Plugin loading | Plugins are ES modules, loaded with `import()`. An import map provides `vue` and `kiwiirc`, as real files emitted at build time (not `blob:` URLs). `es-module-shims` covers browsers without import maps. Each plugin declares the Vue and Kiwi version ranges it supports. Single-file plugins with string templates get the Vue template compiler lazily (`registerRuntimeCompiler`), only when they need it. |
| Virtualisation | virtua, for the message list, nicklist and channel list. |
| Embedded media | Rows that hold an active embed stay mounted, using virtua's `keepMounted`. Embeds are never moved in the DOM. |
| Input | Lexical, with a flat structure: line nodes containing text, emoji, nick, channel and code nodes. Formatting is stored as IRC attributes on text nodes, never as nested elements. Port the existing Lexical code (section 3). |
| CSS | Dart Sass and PostCSS (autoprefixer). Design tokens are CSS custom properties on `.kiwi-wrap`. Component styles are unscoped, with `kiwi-`, `kc-`, `u-`, `irc-fg-`, `irc-bg-` and `g-` class prefixes. Container sizes come from `ResizeObserver` classes. |
| Themes | SCSS theme maps compiled into committed, readable `static/themes/<name>/theme.css` files. |
| Icons | Font Awesome 7 free SVG icons, imported explicitly per icon (no scanning, no comment hints), rendered by a `<KiwiIcon>` component, with a plugin icon registry. |
| Tests | Vitest with jsdom for logic. Vitest browser mode for anything that depends on layout. Playwright with a mock IRC WebSocket server. A small protocol suite against Ergo in CI. axe in Playwright. |
| Draft IRCv3 | Off by default, behind a central switch in the middleware registry. Exception: drafts the current application already uses (`draft/chathistory`, `+typing`) keep their current default. |
| Lint | Latest ESLint (flat config) and Stylelint, keeping the current code style (section 11). No blocks that switch rules off. |
| Spelling | British English in new and rewritten code, comments, documentation and new user-facing strings. Do not rename untouched identifiers, or reword existing source strings, only for spelling. |
| Commits | At most about 800 changed lines per commit (excluding generated files and lockfiles), with one concern each. Every commit builds, except inside migration phase 1. |

## 3. Existing Code to Port

Read these sources with git (`git fetch`, `git show <ref>:<path>`), not through a web browser. Port them in small commits, adapted to sections 2 and 4.

Never port:

- `'kiwi public'` markers;
- CommonJS output;
- `VueCompat.js`;
- global mixins;
- any design that moves embeds in the DOM.

**`ItsOnlyBinary/kiwiirc`, branch `vue3-20261119`:**

| What | Path | Notes |
|---|---|---|
| Vue 3 migration plans | `plans/vue3-migration.md`, `plans/01-*.md` to `plans/06-*.md` | The phase sequence and gates in section 2 |
| Plan format | `plans2/01-*.md` to `plans2/22-*.md` | Model for plan bodies (section 5) |
| Vitest setup | `vitest.config.js`, `tests/setup.js` | Vue alias with the compiler, `.html` imports, virtual locale modules, build constants |
| Playwright and mock IRC server | `playwright.config.js`, `tests/e2e/mock-irc-server.js`, `tests/e2e/static-server.js` | Configurable capabilities and ISUPPORT; `send`, `broadcast`, `onCommand`, `waitForCommand` |
| Vue 2 bundle baseline | `plans2/baseline-metrics.md` | Check against a fresh build, then use it as the baseline |
| lodash, Tinycon and xhr replacements | `src/helpers/utils.js`, `src/libs/FaviconBadge.js`, `src/libs/ConfigLoader.js` (`fetch()`) | |
| Persistence | `src/libs/StatePersistence.js`, `src/libs/storage/Local.js` | Scopes, `005 NETWORK` keys, one-way import of the old `kiwi-state` record, quota guards |
| Ignores | `src/libs/IgnoreManager.js` | Hostmask and `$a:account` matching, persistence, query suppression |
| PART race guard | `partingBuffers` in `src/libs/state/NetworkState.js` and `src/libs/state.js` | |
| IRCv3 middlewares | `src/libs/ircv3/` | Add central draft gating |
| IRC colours and formatting | `src/helpers/IrcColours.js`, `src/libs/MessageFormatter.js`, `src/libs/renderers/Html.js` | Colours 0–99, `\x1E`, `\x11`, `\x16`, `\x04` |
| irc-framework notes | `plans2/irc-framework-improvements.md` | Starting content for `plans/irc-framework-improvements.md` |
| SCSS architecture | `src/styles/` | Tokens, breakpoints, mixins, resets, utilities |
| Theme builder and themes | `scripts/build-themes.js`, `build/plugins/webpack/theme-compiler-plugin.js`, `src/styles/themes/` | All 12 themes |
| Container-size layout | `src/composables/useLayout.js` | |
| Embedded mode | `src/embed.js`, `docs/embedding.md` | `createKiwiApp`, `kiwi.mount`, `kiwi.unmount`, `layout` configuration |
| Icons | `src/components/utils/KiwiIcon.vue`, `src/helpers/Icons.js` | Change discovery to explicit imports |

**`ItsOnlyBinary/kiwiirc`, branch `vue3-20260317-lexical`:**

| What | Path |
|---|---|
| Lexical input | `src/libs/lexical/`, `src/components/utils/NewIrcInput.vue` |
| HTML to IRC conversion | `src/helpers/Html2Irc.js` |
| Tests | `tests/unit/CodePlugin.spec.js`, `BoundaryPlugin.spec.js`, `Html2Irc.spec.js`, `UserNode.spec.js`, `BufferNode.spec.js` |

**`ItsOnlyBinary/kiwiirc`, branch `vue3-20260317-all`:** the loading splash screen, in `static/index.html` and `src/main.js` (commit `c8145a39`).

**`CoryChaplin/kiwiirc-v2`, branch `europnet-vue3`:** components running in production. Ignore commits specific to europnet (theme, branding).

| What | Path |
|---|---|
| virtua message list | `src/components/MessageList.vue` |
| virtua nicklist, incremental sort, scroll position per buffer | `src/components/Nicklist.vue` |
| State browser | `src/components/StateBrowser*.vue` |
| Message lists of recent buffers kept alive | `src/components/Container.vue` |

It uses the `ItsOnlyBinary/virtua#vue3-kiwiirc` fork of virtua. Find what the fork changes, and use upstream virtua if it now covers that.

**`CoryChaplin/kiwiirc-v2`, branch `esm-plugins-proto`:**

- `src/libs/EsmPlugins.js`: ES module plugin loading with an import map. Replace its `blob:` URLs with real files.

**Plugins already ported to ES modules** (branch `vue3-esm`): `CoryChaplin/kiwiirc-plugin-asl` and `CoryChaplin/plugin-emojis`.

**Specifications:** `docs-temp/irc-specifications/` and `docs-temp/ircv3-specifications/`.

## 4. Known Facts and Traps

These have been verified. Apply them.

### Vue 3 reactivity

- With `shallowReactive` objects, changing a nested plain object in place does not trigger anything. This is how these failed silently:
  - the `modes` array of a user's per-buffer entry (the nicklist missed `+o` and `+v`);
  - a user's `typingState` (typing indicators never showed).

  The freeze rule in section 2 exists for this.
- Importing saved state must merge into the existing reactive objects, never replace them. Replacing `user_settings`, `network.connection`, `network.settings` or `buffer.settings` with parsed objects disconnects the UI and persistence.
- Never make messages reactive with `reactive(this)`. Every read in the message list is then tracked, and nested objects are proxied as they are read.
- Class instances inside `reactive()` break identity checks between raw objects and proxies (`===`, `Map` keys, `indexOf`), and private `#` fields.
- Vue caches component options per application (`propsCache`, `emitsCache`, `optionsCache`). Overwriting a component's exported object after first use has timing-dependent effects. This is why component replacement is resolved at render time (section 2).
- Vue 3 transition classes are `-enter-from` and `-leave-from`. Leftover Vue 2 names (`-enter`, `-leave`) fail silently.
- The splash screen delays the mount. Plugin events such as `ready` must fire after the real mount.
- Rebuilding a message list on every buffer switch costs about 200 ms in a production profile, mostly setting message HTML again. Keep the lists of recently viewed buffers alive.
- The nicklist must sort incrementally, and keep a scroll position per buffer. A full re-sort makes it jump.

### DOM and testing

- Removing an `<iframe>` from the document destroys its browsing context: it reloads when inserted again. Removing a `<video>` or `<audio>` element pauses it. `<Teleport>` and any reparenting do both.
- jsdom has no layout:
  - virtua renders no rows there;
  - scroll, `ResizeObserver`, caret and theme behaviour cannot be tested there;
  - timings measured in jsdom say nothing about the application.
- Chromium blocks WebSocket connections from pages created with Playwright's `page.route().fulfill()` (`ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`). Serve synthetic pages, such as an embedding host page, from a real HTTP server on `127.0.0.1`.
- Keep end-to-end tests offline: block external requests, and intercept `static/config.json` in each test.
- Vitest does not support Jest's `(done)` callbacks: use `async` tests. `vi.mock()` factories for default exports return `{ default: ... }`.
- A generated source file that is gitignored makes `yarn lint` fail on a fresh clone. Commit generated sources, or generate them in a script that every entry point runs.

### Browser baseline techniques

| Feature | Baseline support | Do this |
|---|---|---|
| Import maps | Chrome 89, Firefox 108, Safari 16.4 | `es-module-shims` |
| Container queries | Chrome 105, Firefox 110, Safari 16 | `ResizeObserver` classes `.kiwi-wrap--size-xs/sm/md/lg` (below 380 px, below 560, below 900, and 900 or more) |
| `@layer` | Safari 15.4 | Do not use it |
| `:has()` | Firefox 121, Safari 15.4 | Do not use it |
| `:focus-visible` grouped with other selectors | Safari before 15.4 drops the whole rule | Keep it in its own rule, with a `:focus` fallback |
| `<dialog>`, `inert` | Safari 15.4 and 15.5, Firefox 98 and 112 | Own focus trap, or a polyfill |
| `Array.prototype.at`, `Object.hasOwn`, `structuredClone` | Safari 15.4 | Avoid, or polyfill explicitly |
| ES2022 syntax | Partial before Safari 15 and Firefox 90 | Transpiled by the build targets |

Other rules:

- Under `prefers-reduced-motion`, use `transition-duration: 0.01ms`, not `transition: none`, wherever code waits for `transitionend`.
- Use `pagehide`, not `unload`. Chromium restricts `unload`.
- Check the minimum versions of Lexical, virtua and the other runtime dependencies against the baseline.

### Embedding and CSS isolation

- Drawers, modals, overlays and backdrops use `position: absolute` inside `.kiwi-wrap`, never `position: fixed`.
- The bundle contains no `html`, `body` or `#app` rules. The standalone page's full-height rules live in `index.html`.
- Theme files set tokens on `.kiwi-wrap`, never on `:root`.

### IRC and irc-framework

- `irc-framework` upper-cases ISUPPORT token names: `draft/ICON` is stored as `DRAFT/ICON`.
- `irc-framework` 4.14 brings in lodash, core-js, `buffer` and `stream-browserify`. Nested `BATCH` drops inner messages. `client.action()` and `client.ctcpRequest()` drop message tags. Record these in `irc-framework-improvements.md`, and do not patch `irc-framework` internals.
- Sending a tagged `/me` works through `ircClient.raw(new Irc.Message(...))`.
- Under `rfc1459` case mapping, `[]\` and `{}|` fold to each other. `toUpperCase()` and `toLowerCase()` are wrong for nicks and channels.
- `master` has a bug in `state.removeBuffer()`, which uses `network.d` instead of `network.id`, so query users are never cleaned up. The ported state code must not carry it over.

### Tooling and translation

- `escapeHtml` must keep `lodash.escape` semantics (`&`, `<`, `>`, `"`, `'`), because the message renderer relies on it.
- Crowdin uses the English text of `src/res/locales/app.dev.po` as its source. Editing that text flags or invalidates every translation of the string. `app.en-US.po` already exists for US spellings.
- The Vue template compiler uses `new Function`, so it needs `'unsafe-eval'` in a Content Security Policy.
- An import map pointing at `blob:` URLs needs `blob:` in `script-src`, and cannot be cached.

## 5. Working Method

### Stages

Run one stage per session. At the end of each stage, update `plans/plan-memory.md` and stop.

1. **Map.** The coordinator alone writes `plans/codebase-map.md`: directory map, entry points, key modules, conventions. It also splits this prompt into `plans/requirements/<area>.md`, so that each agent reads only its own area.
2. **Outline.** Write `plans/outline.md`:
   - 10 to 15 plans, with dependencies and order;
   - the v3.0 or v3.x classification of each requirement;
   - for each plan, which sources from section 3 it ports.
3. **Plans.** Write the plans in batches, one agent per plan.
4. **Review.** One agent checks the plans against each other and against this prompt. It looks for conflicts, gaps, wrong dependency order, factual claims about code that does not exist, and contradictions with sections 2 and 4.
5. **Implementation.** One plan at a time, in the outline order.

### Agents and budget

Usage limits are a hard constraint. A run that hits the limit loses every agent still running.

- Run at most three agents at once. Start the next batch only when the previous one's output is on disk.
- Use Haiku or Sonnet at low or medium effort for finding files and facts. Use Opus for the outline, design decisions inside a plan, and the review. State the model and effort in every brief.
- Each brief is self-contained. It says:
  - what the agent owns;
  - the exact files and sources to read;
  - the output file;
  - what done looks like.
- Agents return at most 150 words: the path they wrote, its status, and blocking questions.
- Each agent creates its output file at once, with `status: in-progress`, and adds to it section by section.
- Before starting a task, check its status. Skip `done`, resume `in-progress`.
- Only one agent changes code at a time. Agents may read and plan in parallel. Work on the current branch, without worktrees.
- Only the coordinator writes the shared files in `plans/`.

### Plan files

Every plan starts with this header:

```markdown
status: not-started | in-progress | done | blocked
release: v3.0 | v3.x
depends-on: <plan files>
sources: <section 3 entries ported>
last-updated: <date and commit SHA>
next-step: <one line>
```

The body is 70 to 130 lines:

- goal and approach;
- the requirements and section 4 traps that apply;
- a review focus: the points most likely to go wrong;
- tasks, each listing the files it creates, changes and deletes, and the interfaces it uses and produces;
- tests;
- one verification gate (section 13).

A plan is implemented as several commits (section 2), and keeps the application building and starting at the end. Migration phase 1 is the only exception.

### Shared files in `plans/`

- **`plan-memory.md`:** current direction, completed plans, work in progress, conventions, known problems. Keep it under about 100 lines. Move per-plan detail into the plan itself. Check every commit SHA you record with `git cat-file -e`.
- **`revisit-decisions.md`:** choices made inside plans that have real alternatives, compromises and temporary solutions. For each one: the choice, why it was made, the alternatives, the trade-offs, and what would justify revisiting it.
- **`questions.md`:** questions for the maintainer. For each one: the options, your recommendation, the option applied meanwhile, and the answer once given. Do not wait for an answer: apply the recommendation and continue. Stop only when every option would be expensive to reverse.
- **`irc-framework-improvements.md`:** problems and missing features in `irc-framework`. For each one: the problem, its impact, the proposed change, the specification, and whether it is confirmed or speculative. Do not change `irc-framework` itself.

### Every run

**At the start:**

1. read `plan-memory.md`, `revisit-decisions.md` and `questions.md` (apply new answers);
2. read the plan being worked on;
3. check the code it touches, rather than trusting earlier notes.

**At the end:**

1. update the plan's header and body;
2. update `plan-memory.md`;
3. record new decisions, questions and `irc-framework` items;
4. write down the next step.

## 6. Requirements by Area

### 6.1 Application and state

- Clear ownership. For every piece of state, it must be clear where it lives, who changes it, and how components read it.
- No unnecessary global reactivity. Watchers and computed values must not fire for unrelated changes.
- Persistent data, runtime state and presentation state are kept separate. Persistence never walks the reactive graph.
- Lookups of networks, buffers, users and messages by ID or name take constant time.
- Messages are inserted in sorted order: append when in order, binary search otherwise.
- Every bug in section 4 has a regression test. So does reactivity: updates trigger, and unrelated changes do not.
- The application can be mounted and unmounted cleanly, including inside another Vue 3 application.

### 6.2 Plugin API

Everything plugins can do today must stay possible:

- add UI elements, tabs, views and sidebar content;
- run code at startup;
- replace or extend components and services;
- use a public API;
- use runtime-compiled string templates;
- add translations and configuration defaults;
- register startup screens.

Names and signatures may change.

Also:

- **New extension points:** message renderers and formatters, input commands, settings panels, theme registration, IRCv3 capability hooks, scoped plugin storage, and a plugin lifecycle (load, unload, enable, disable).
- **Reference plugins.** In the map stage, list the `plugin-*` repositories of the `kiwiirc` GitHub organisation, and record which APIs and internal modules each uses. Port three of them to the new API as tests: one that adds UI, one that replaces a component, and one that registers a command or message hook.
- **Build check.** Before webpack is removed, demonstrate these four in Playwright on the Vite build:
  1. a single-file plugin with a string template;
  2. an externally built ES module plugin sharing Kiwi's Vue;
  3. replacing a component;
  4. replacing a service.
- **Documentation:**
  - an API reference;
  - a migration table from `addUi`, `addTab`, `addView`, `showInSidebar`, `addStartup`, `replaceModule`, `kiwi.require` and the rest to their replacements;
  - an example plugin that uses the whole API, with tests.

A thin compatibility layer for old names is allowed only if it is small and does not shape the new design.

### 6.3 Configuration

Separate these layers:

- application defaults;
- deployment configuration;
- user preferences;
- per-network settings;
- per-buffer settings;
- plugin configuration;
- runtime state.

Validate configuration consistently. Include the embedded and fixed-channel options (section 6.13), the persistence scopes, and the draft IRCv3 flags. Backwards compatibility with the old configuration format is not required.

### 6.4 Persistence

- Independent scopes, each with its own switch:
  - global settings;
  - saved networks;
  - per-network settings, keyed by the `005 NETWORK` name with a fallback to the server name;
  - per-buffer settings, keyed by network and case-mapped buffer name;
  - ignores;
  - optional recent message previews.
- Writes are triggered by store functions and debounced, with no deep watchers.
- Stored settings are applied when network information arrives, including deployments that supply networks externally.
- The stored format is versioned.
- **Existing users' data:** on first start, import the old `kiwi-state` record, keep it until the import succeeds, and tell the user if anything could not be imported.
- **Passwords:** server, SASL and bouncer passwords are stored in plain text today. Give the user a choice to store them or not, document the default, and do not store them in embedded mode unless configured to.

### 6.5 IRC and IRCv3

- Follow the RFCs and IRCv3 specifications in `docs-temp/`. Keep protocol handling separate from presentation.
- Use one middleware registry for IRCv3 features, with central draft gating (section 2).
- **v3.0 protocol scope:**
  - everything supported today;
  - `echo-message`;
  - `labeled-response`;
  - `standard-replies`;
  - post-connect SASL;
  - `bot-mode`;
  - `utf8-only`, with UTF-8-safe line splitting;
  - netsplit and netjoin collapsing;
  - behind their flags: `draft/read-marker`, `+reply`, `+draft/react`, `draft/message-redaction` and `draft/ICON`.
- For every other specification in `docs-temp/ircv3-specifications/`, record its status (final, draft or experimental) and a priority in the plans. Do not implement them in v3.0.
- Respect `CASEMAPPING` everywhere names are compared.

### 6.6 Message list

- **Virtualisation:** virtua, with stable scrolling when older history is prepended, and sticky scroll to the bottom.
- **Embedded media:** see sections 2 and 4. Limit how many embeds stay alive per buffer, and clean them up when a buffer closes. Test in a real browser that an embedded page does not reload after scrolling away and back.
- **Layouts:**
  - Modern: grouped messages, avatars, author and mode, timestamps, hover actions.
  - Compact: one line per message, aligned nick column, optional monospace.
  - Stream: narrow embeds and fast live chat, author inline with the message.
  - Bubbles (v3.x): incoming and outgoing bubbles, grouped, suited to queries and mobile.

  All layouts share one row component and the same message functions. Map the saved `inline` setting to `stream`.
- **Scroll to bottom:** a floating button whenever the user is reading older messages, showing the count of new messages.
- **Copy and export:** copying several messages must work without `document.execCommand`. Export a whole buffer as readable `.txt`.

### 6.7 Input (Lexical)

Port the existing Lexical input and extend it.

**Formatting:**

- foreground and background colours 0–99;
- bold, italic, underline, strikethrough, monospace;
- inline code;
- emoji;
- nick and channel tokens.

The structure stays flat (section 2).

**IRC output.** Generate the shortest correct IRC formatting:

- emit only the attributes that change between runs;
- use `\x0F` and reopen when that is shorter than closing attributes one by one;
- use a 1-digit colour code when the next character is not a digit, and a 2-digit code when it is, or when it is a comma followed by a digit;
- set a background without a foreground as `\x0399,<bg>`;
- clear a background while keeping the foreground;
- close styles at each newline;
- emit no trailing resets.

Respect the IRC line length, splitting on UTF-8 boundaries.

**HTML and paste:**

- convert pasted HTML (nested `<b>`, `<i>`, `<u>`, `<s>`, `<code>`, styled spans, `<br>`, `<div>`, `<p>`, emoji images), IRC control codes and plain text into the flat structure;
- map colours to the nearest IRC colour.

Test round trips (IRC to editor to IRC, HTML to IRC) and output length, table-driven.

**Inline code (backticks):**

- In the message list:
  - render code with a monospace font, a distinct background and padding, the same way in every layout and theme;
  - do not parse links, emoji, formatting or nicks inside it;
  - copy it cleanly.

  Define and document how backticks relate to `\x11`, and what happens with unmatched backticks, empty code, escaped backticks and adjacent code spans.
- In the editor:
  - typing a closing backtick converts the text since the opening one, and an undo restores the backticks;
  - typing a backtick or using the toolbar or a shortcut wraps a selection;
  - the toggle works on selections that partly overlap code;
  - typing at either edge behaves predictably, and there is an obvious way out (Right arrow, Space);
  - Backspace at either edge, or on the last character, removes or unwraps the code with no leftover invisible state;
  - caret and selection are correct across code boundaries;
  - pasting code, text containing backticks, or HTML works;
  - other formatting around and inside code behaves sensibly;
  - IME composition, mobile keyboards and Safari work;
  - it is always visible what is inside code.

  Cover these with unit tests and Playwright tests.

**API.** The editor has a documented interface for components and plugins: insert text, insert emoji, apply formatting, get and set the value, get IRC output, get and set the current word, focus.

### 6.8 Interface and pain points

- **State browser:** collapsible by the user on every screen size, with a visible toggle and a keyboard shortcut. When collapsed, it can be an icon rail that still shows unread and highlight markers. The choice persists. Embedded configuration sets the initial state. ARIA state and focus stay correct.
- **Ignores:** persistent, managed in Settings, matching hostmasks and accounts. They survive quit, part, reconnect and nick changes. Ignored users cannot open a query buffer: the check happens before the buffer is created.
- **Parting:** messages that arrive during a PART must not reopen the buffer.
- **Disconnect:** an explicit action that sends QUIT, pauses automatic reconnection, and keeps the network and its buffers.
- **About page:**
  - version, build date and commit SHA (injected at build time, copyable);
  - licence;
  - credits, including third-party libraries;
  - active IRCv3 capabilities;
  - keyboard shortcuts, generated from the shortcut registry (including plugins' shortcuts), also opened with `?`.
- **Startup screens:** Welcome, Custom Server, KiwiBNC, ZNC Login and Personal share one layout, one set of controls and one responsive behaviour.
- **CAPTCHA:** works on the first connection and on reconnection; tokens and widgets are reset and cleaned up.
- **SASL:** available in the interface and in network settings, including after connection.
- **Font size:** a user setting that works in every layout and size.
- **Mobile:** no control hidden or overflowing. Use wrapping, scrollable tabs and overflow menus.
- **MediaViewer:** a resizable split with the chat (mouse and touch, minimum and maximum sizes, the size remembered). Changing its presentation must not reload the media. The pop-out floating window is v3.x.

### 6.9 CSS and themes

- Keep the class prefixes from section 2.
- No style leaks into the host page, and none from it. Use no broad selectors, low specificity, and `:where(.kiwi-wrap)` for element resets.
- No `!important`, no `float`, no `transition: all`.
- Use a z-index token scale.
- Animate only `transform` and `opacity`.
- Use CSS logical properties throughout.
- **Tokens:** semantic tokens (surfaces, text, borders, accents, states, typography, spacing, radius, IRC palette).
- **Themes:** the 12 built-in themes are Default, Dark, Coffee, GrayFox, Nightswatch, Osprey, Radioactive, Sky, Elite, Midnight, Nordic and High Contrast.
  - Nightswatch: a near-black canvas, dark grey highlights, muted readable accents.
  - Radioactive: a CRT green look, with its effects off under reduced motion.
  - Midnight: deep navy, dark.
  - Nordic: cool slate, light.
  - High Contrast: contrast first.
- **Contrast:** text contrast meets AA in every theme (AAA for High Contrast), checked by a test.
- **Colour scheme:** each theme declares it (light or dark, with an optional override for Embedly). It sets CSS `color-scheme` and is passed to Embedly. Embeds follow theme changes at runtime. Custom themes and plugins can set it.
- **Generated theme files:**
  - committed in `static/themes/`, readable and commented as templates;
  - generated deterministically: stable order and format, no timestamps or hashes;
  - written only when their content changes;
  - checked in CI to be up to date.
- **Custom themes** loaded at runtime keep working. Document the new tokens, with a table mapping the old CSS variables to them, for theme authors.

### 6.10 Icons

- Use the system in section 2, with consistent sizes.
- Plugins can register their own icons:
  - an identical duplicate does nothing;
  - a conflicting one warns and keeps the first, unless the plugin explicitly asks to replace it;
  - namespaced names are encouraged.

### 6.11 Accessibility

- Semantic landmarks, correct headings, accessible names.
- The message list is a log:
  - announcements are configurable (highlights, private messages, joins), never duplicated, and never flooding;
  - virtualisation keeps reading order and focus.
- The state browser, nicklist, tabs, menus, dialogs and popovers follow WAI-ARIA practices:
  - full keyboard operation, with roving tabindex where it fits;
  - focus trapped and restored in modals;
  - visible focus.
- No information carried by colour alone. Touch targets are large enough.
- Skip links. Respect `prefers-reduced-motion` and `prefers-contrast`. Zoom and font scaling work.
- The input and its formatting toolbar and colour pickers work with a keyboard and a screen reader.
- Keyboard shortcuts come from one registry. They avoid screen reader and host page conflicts.
- axe runs in Playwright. Record manual NVDA and VoiceOver checks in the plans.

### 6.12 RTL

- Use logical properties everywhere.
- Use `dir="auto"` or `<bdi>` for messages, nicks, topics and the input. Mixed directions (nicks, URLs and code inside RTL text) render correctly.
- The editor handles bidirectional text and the caret.
- RTL interface locales mirror the layout: panes, sidebar, directional icons, handles. Full mirroring is v3.x.
- Include RTL cases in the Playwright tests.

### 6.13 Responsive layout and embedding

- Layouts adapt to the size of their container, not the viewport (section 4).
- **Embedded mode:**
  - a custom mount target, automatic or host-controlled mounting and unmounting;
  - configurable visibility of the state browser, header and sidebar;
  - configurable asset base URL;
  - a default message layout.
- **In embedded mode, leave the host page alone:** no document title changes, no favicon changes, no `beforeunload` handler, and keyboard shortcuts only while focus is inside `.kiwi-wrap`.
- **Fixed channel:**
  - join the configured channel automatically and rejoin it;
  - show server notices and errors in it;
  - optionally block switching to other buffers, and hide navigation that cannot be used.

  Implement the lock in one place.
- Use as an importable module in other Vue 3 projects (v3.x): keep it possible.
  - a `createKiwi()` factory;
  - Vue as a peer dependency;
  - state scoped per instance;
  - an `exports` map.

### 6.14 Startup

- **Inline splash screen:**
  - HTML and CSS in `index.html`, with no extra requests;
  - themeable and namespaced;
  - `role="status"`, and reduced motion respected;
  - shows an error with a retry if loading fails;
  - removed cleanly on mount, including in embedded mode.
- **No blocking at startup:** load the configuration, theme and plugins in parallel. Plugins never block the first render.
- **Lazy loading:** load these on demand:
  - Lexical;
  - the emoji picker;
  - settings;
  - the MediaViewer;
  - the About page;
  - Embedly;
  - inactive themes;
  - locales;
  - the Vue template compiler.
- **Assets:** hashed and long-cached, with gzip and brotli.

## 7. Performance Budgets

Measure in a real browser with Playwright and the mock IRC server. Record the baselines from the current Vue 2 application in the first phase.

**Reference load:**

- 5 networks and 50 channels;
- 5,000 messages in each of 10 busy channels;
- a 2,000-user nicklist;
- 20 incoming messages per second across channels.

| Measure | Budget |
|---|---|
| Buffer switch, to first rendered messages | Under 100 ms on a mid-range laptop. Also report it under 4x CPU slowdown |
| Scrolling history | No long task over 50 ms |
| Memory | Stable over a one-hour soak at the incoming rate. Set the budget from the baseline |
| Initial JavaScript and CSS | At most 200 KB gzip for the entry chunks, checked in CI |
| Time to interactive | Recorded on throttled slow 4G with 4x CPU slowdown, and must not regress |

## 8. Security

- **Escape all IRC text** before HTML: messages, nicks, topics, CTCP replies, real names, away messages. Test with hostile input. Rendering works under Trusted Types.
- **Links:** only `http`, `https`, `irc` and `ircs` become links, unless more are configured. External links use `rel="noopener noreferrer"`.
- **Iframes** use `sandbox` and a suitable `referrerpolicy`. Automatic previews of third-party content are a user setting, with a deployment default.
- **Embedded mode:** check `event.origin` on every `postMessage`, never send with `*`, and expose nothing beyond the documented API.
- **Content Security Policy:**
  - document a recommended CSP;
  - the default build works under it, with the splash screen allowed by hash;
  - `'unsafe-eval'` is needed only when string-template plugins are used.
- **Plugins** come only from the deployment configuration, never from user input or URL parameters. Document that plugins have full access to the page.
- **Dependency audit** in CI.

## 9. Internationalisation and Language

- **i18n:**
  - every user-facing string goes through i18n;
  - a test fails on keys used but missing from `app.dev.po`, and reports unused keys;
  - add new keys only to `app.dev.po`, and never edit the other `.po` files by hand (Crowdin manages them);
  - use i18next plurals and interpolation, never concatenation;
  - format dates, times and numbers with `Intl`;
  - load only the active locale, and set `dir` from it;
  - plugins can add translations.
- **Language** (section 2): JavaScript ES2022 and British English. Keep external API names, protocol terms and third-party identifiers as they are.

## 10. Tests

- **Vitest:** logic, state, persistence, formatting, serialisation, the plugin API, and reactivity (tests that check what triggers and what does not).
- **Vitest browser mode:** virtua, the Lexical editor and theme CSS.
- **Playwright with the mock IRC server:**
  - connecting, joining and switching;
  - sending and receiving, formatting;
  - user interactions, channel and network management;
  - embedded content;
  - plugin loading and replacement, the reference plugins;
  - responsive sizes (1280×800, 375×812, and a 320 px embed beside a video);
  - embedded and fixed-channel mode;
  - RTL;
  - the themes and layouts;
  - axe.
- **Ergo in CI:** capability negotiation, SASL, `chathistory`, `labeled-response`, `batch`, and the draft features with their flags on.
- **Coverage targets** on critical modules (state, message parsing and rendering, HTML to IRC, plugin API), not one global percentage.
- During development, run the tests for the code being changed. Run the full gate at the end of each plan.

## 11. Dependencies, Tooling and `.github`

- **Dependencies:**
  - update every dependency to its latest compatible version;
  - remove Vue CLI and everything belonging to it (`vue.config.js`, `@vue/cli-*`, `vue-cli-service` scripts), Font Awesome 4, lodash, xhr, Tinycon, `vue-virtual-scroller`, unneeded core-js and obsolete CSS tooling;
  - remove `src/thirdparty`: move anything still needed into the core or a plugin, and remove its build and documentation references;
  - justify every new dependency.
- **Code style:** keep it under the latest ESLint and Stylelint:
  - 4-space indentation, single quotes, semicolons;
  - LF, trailing newline, no trailing spaces;
  - trailing commas in multi-line arrays and objects;
  - no space before a function's parentheses;
  - quote properties consistently, as needed;
  - one attribute per line in multi-line templates;
  - lines of at most 120 columns;
  - the class prefix rule, the Vue and accessibility rules, Stylelint SCSS rules and property order, no `!important`.

  Migrating a config must not change formatting. `yarn lint` must pass.
- **`.github`:**
  - workflows on Corepack Yarn and supported Node LTS, with pinned action versions and least-privilege permissions;
  - lint, unit tests, build, Playwright and Ergo;
  - caching and concurrency control;
  - artefacts: build, coverage, bundle report and Playwright traces;
  - checks that the generated themes are up to date and that the bundle stays within budget;
  - build info (version, SHA) for the About page;
  - updated issue and pull request templates, contributing guide, security policy, code owners, and Dependabot or Renovate;
  - consider CodeQL and dependency review.

## 12. Documentation

In a `docs/` directory, in British English, kept accurate as the code changes:

- **Hosting:**
  - building and serving the static files;
  - nginx, Apache and Caddy examples;
  - the WebSocket and IRC gateway (webircgateway);
  - reverse proxy and HTTPS;
  - caching and compression;
  - asset locations;
  - CSP;
  - Docker if relevant;
  - upgrading;
  - embedding in other sites.
- **Configuration:**
  - a complete reference of every layer in section 6.3, with examples and validation behaviour;
  - the persistence scopes;
  - the draft flags;
  - embedded and fixed-channel options;
  - themes and how to create one.
- **Plugins:**
  - **single-file plugins**, without a build step: the public API, Vue, string templates;
  - **bundled plugins**: a Vite starter, sharing `vue` and `kiwiirc`, development workflow, testing, versioning, distribution;
  - lifecycle, settings, styling, accessibility and security expectations;
  - the migration table and examples.
- **Contributors:** setup (Corepack, Yarn, Node LTS), build, tests, lint, architecture overview, conventions.

## 13. Verification Gate

Run at the end of every plan, and fix every failure before marking it done:

- `yarn lint`, passing on a fresh clone;
- `yarn test:unit`;
- `yarn build`, within the bundle budget;
- the Playwright tests for the areas changed, with axe;
- the Ergo suite, when protocol code changed;
- the generated-themes check;
- the performance harness, when the plan touched state, rendering or the message list, compared with the previous results.

## 14. Acceptance Criteria

1. Every v3.0 item in section 1 is done. v3.x items are recorded, with their design hooks in place.
2. Every decision in section 2 is implemented, or its replacement has been agreed in `questions.md`.
3. Every source in section 3 is ported, or its replacement is justified in its plan.
4. Every trap in section 4 that applies has a test.
5. The three reference plugins and the example plugin pass their tests on the final build.
6. The performance budgets in section 7 are met, against the recorded baselines.
7. Existing users' stored data is imported on upgrade.
8. Sections 8, 9, 11 and 12 are met.
9. No Vue CLI, webpack (unless the build fallback was used), `@vue/compat`, `src/thirdparty`, `build-temp/` or `docs-temp/` remains.
10. A final review covers accessibility, keyboard use, responsive behaviour, every theme and layout, embedded mode, plugins, protocol correctness, RTL, slow-connection startup, documentation, memory, bundle size and stability. Its results are in `plans/final-review.md`.
