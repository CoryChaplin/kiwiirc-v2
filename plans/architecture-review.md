# Kiwi IRC v3 – Architecture Review of the Migration Options

Written by Claude (Anthropic) at Cory's request, 1 December 2026.

This reviews four ways to reach Kiwi IRC v3:

1. The original modernisation prompt on `ItsOnlyBinary/kiwiirc` `vue3-20261201` (`plans/prompt.md` at `fe0d0910`).
2. The revised prompt on this branch (`plans/prompt.md`, commit `bb9b9e5f`).
3. The existing Vue 3 code: `vue3-20260317-all`, plus the fixes on `europnet-vue3` and the ES module plugin prototype on `esm-plugins-proto` (`CoryChaplin/kiwiirc-v2` at [`a82978ee`](https://github.com/CoryChaplin/kiwiirc-v2/tree/a82978ee59bdb7fe82dff61b89b125a459cb468f)).
4. An alternative proposed here.

Both prompts were read in full. The code claims about `esm-plugins-proto` were checked against the code, a production build (`yarn build`) and the unit test run with coverage. Links below point to that commit.

## Summary

Both prompts answer the question "how can agents recreate Kiwi from scratch?". The more useful question is "how do we ship v3.0 from the Vue 3 code that already runs in production?".

The recommendation is:

- Keep the revised prompt as the **functional specification**. Its requirements, pain points and acceptance criteria are good.
- Change its **starting point**: build v3.0 on the existing Vue 3 lineage, not on the Vue 2.7 `master`.
- Change its **ambition for v3.0**: a parity release with a clean plugin contract and performance budgets. The redesigns follow in v3.x, each behind a contract.
- Fix three structural problems in the existing code first: bundle size, the reactivity model, and a plugin API that makes 91 internal modules public.

| | Original prompt | Revised prompt | Existing Vue 3 code | Proposal |
|---|---|---|---|---|
| Correct starting assumption | No | Yes | Yes | Yes |
| Delivery risk | Very high | High | Low | Low |
| Functional requirements | Good | Very good | – | Reuses the revised prompt |
| Plugin architecture | Undefined | Prototype adopted as reference, not challenged | Works, but fragile, and freezes 91 modules | Versioned contract and registries |
| Performance | Intentions | Measurable targets | ~490 KB gzip initial JS, nothing lazy-loaded | Budget enforced in CI |
| Time to a shippable v3.0 | Unbounded | Long | Short | Short |

## 1. The original prompt

**It asks for a rewrite.** It calls for a "substantial architectural recreation", says "most of the application should be considered available for redesign or complete rewriting", and lists 38 deliverables. A design review would send it back, because it has no:

- non-goals;
- alternatives compared with data;
- rollout or rollback plan;
- success metrics.

**It starts from a wrong premise.** Section 4 says the Vue 3 migration is complete, but the branch is upstream `master` on Vue 2.7 with Vue CLI. Agents would plan on top of code that does not exist.

**It is a wish list, not a plan.** The framework migration, the build change, the state redesign, the CSS redesign, 12 themes, 4 message layouts (including Bubbles), the MediaViewer popout, a library build and "all IRCv3 features" all sit at the same level. When a migration and a redesign ship in the same release, a regression cannot be traced to one or the other.

**It contains contradictions it does not resolve:**

- **Browser baseline.** Chrome 88 and Safari 14.1 do not support import maps, which the recommended plugin architecture needs, or container queries, which it also asks for.
- **Composition API and module replacement.** It asks for `<script setup>` throughout, and for plugins to be able to replace or extend components. A `<script setup>` component is a closed closure: a plugin can no longer patch one method, only swap the whole component. The style requirement reduces the extensibility it asks to keep.
- **A working application between phases.** The Vue 3 and build system change cannot be split into working steps.
- **British English everywhere.** Renaming identifiers is churn with no user value, and rewording source strings for spelling invalidates their Crowdin translations.

**It ignores the existing work.** Three years of `vue3-*` branches, and a port running in production, are not mentioned.

**Its functional content is good.** The user pain points (ignore, part, disconnect, CAPTCHA), the Lexical and code block requirements, HTML-to-IRC conversion and opt-in draft IRCv3 make an excellent functional specification.

## 2. The revised prompt

It is a large improvement on **governance**:

- it corrects the premise and lists the earlier work;
- it runs in resumable stages within an agent budget;
- it classifies every requirement as v3.0 or v3.x;
- it lists the Vue 3 pitfalls already found, each with a required regression test;
- it sets measurable performance targets against a Vue 2 baseline;
- it shows where the browser baseline conflicts with the requested features;
- it adds the migration of users' stored data, security (CSP, `postMessage`, iframes), i18n with Crowdin, and protocol tests against Ergo;
- it acknowledges what jsdom cannot test.

**It treats the symptoms but keeps the strategy:**

- **It keeps the recreation from the Vue 2.7 `master`.** It forbids cherry-picking the ES module prototype and makes `europnet-vue3`, the only code proven in production, a mere reference. The best evidence available is set aside.
- **Its v3.0 scope is still a rewrite**: state, plugin API, CSS and nine themes, Lexical, virtualisation and full documentation. The cut line is too generous.
- **Its first phase cannot be bisected** (Vue 3, the new build and `@vue/compat` in one step), and it is the riskiest phase.
- **A 1,648-line prompt is a risk in itself.** Agents drop instructions, and some contradictions from the original remain (Composition API against replaceability).
- **It leaves the browser baseline as a question.** It should be a decision: Safari 16.4 / spring 2023, because the plugin architecture depends on it.
- **It still misses:**
  - the real bottleneck, which is the maintainer's capacity to review the output;
  - a versioning contract for the plugin API (semver, supported Vue range);
  - a rollout plan (beta channel, dogfooding);
  - IRC `CASEMAPPING` (see 3.2);
  - the global singleton, which conflicts with multiple instances and the library build.

## 3. The existing Vue 3 code (`esm-plugins-proto`)

**Strengths.** It exists, runs, and fixes real bugs measured in production. Two real plugins (asl, emojis) are ported to ES modules. Its performance work is sound and measured:

- messages are `markRaw` with `shallowRef` fields ([`Message.js:72-76`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/Message.js#L72-L76));
- recent message lists are kept alive with a bounded `<keep-alive>` ([`Container.vue:28`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/components/Container.vue#L28)), justified by a profile showing ~200 ms per buffer switch;
- the nicklist is sorted incrementally.

### 3.1 The bundle is too large

A production build ships about **490 KB gzip of JavaScript at startup** (vendors 1.1 MB raw / 368 KB gzip, app 119 KB gzip), and almost nothing is lazy-loaded. The causes:

- The `kiwi:exports` registry imports **91 modules with `import * as`** ([`kiwi-exports.js:80`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/build/plugins/webpack/kiwi-exports.js#L80)). By construction, nothing public can be tree-shaken or split.
- The full Vue build, with its template compiler, is always included ([`base.js:52`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/build/configs/base.js#L52)).
- `@babel/plugin-transform-runtime` with `corejs: 3`, and `proposals: true` in `preset-env` ([`babel.config.js`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/babel.config.js)), combined with a `.browserslistrc` of `> 0.1%, last 4 versions`, put core-js ponyfills everywhere.
- Lexical is loaded eagerly, along with full lodash, `buffer`, `stream-browserify` and Tinycon. Two event emitter packages are shipped (`event-emitter` and `eventemitter3`).

### 3.2 The state model relies on discipline

It mixes classes whose constructors return a `shallowReactive` proxy ([`NetworkState.js:55`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/state/NetworkState.js#L55)), non-enumerable properties set with `def()`, and hand-written in-place merges.

The four production bugs listed in the revised prompt (user modes, `typingState`, saved state import, `user_settings`) are **one class of bug**: an in-place mutation of a nested object that is not reactive. Nothing in the design prevents the next one.

There are also leftovers and latent bugs:

- `singleton.recreate` still calls Vue 2's `$destroy` and `_watchers` ([`state.js:994`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/state.js#L994)), so it throws if called.
- `getUserById` returns nothing and calls `.find` on an object ([`state.js:761`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/state.js#L761)).
- Nicks are keyed with `toUpperCase()` ([`state.js:795`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/state.js#L795)), which ignores the network's ISUPPORT `CASEMAPPING`. Under `rfc1459`, `[]\` and `{}|` are the same nick. This is a protocol correctness bug inherited from `master`, and neither prompt mentions it.

### 3.3 Module replacement is formalised monkey-patching

- `__kiwiReplace` ([Babel plugin](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/build/plugins/babel/kiwi-replaceable-exports.js)) only affects reads made at call time. Anything captured before the replacement keeps the original: a function stored in a variable, a component already listed in `components: {}`, a callback already passed on.
- Replacing a default-exported component object in place ([`GlobalApi.js:325-331`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/GlobalApi.js#L325-L331)) runs into Vue's per-app caches (`propsCache`, `emitsCache`, `optionsCache`). Its effect depends on timing, as the added warning admits.
- **Confirmed bug:** the Babel transform skips default exports, and `replaceModule` filters out `default` without a warning ([`GlobalApi.js:340`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/GlobalApi.js#L340)). So `replaceModule('libs/MessageFormatter', { default: myParse })` silently does nothing, and the message formatter is one of the most useful things for a plugin to replace.
- **The strategic problem:** 91 modules marked `'kiwi public'` are 91 modules that can never be refactored again, because plugins will depend on every observable detail of them (Hyrum's law). That is the opposite of the stated goal of isolating plugins from internal implementation details.

### 3.4 ES module plugin loading: right direction, fragile implementation

[`EsmPlugins.js`](https://github.com/CoryChaplin/kiwiirc-v2/blob/a82978ee59bdb7fe82dff61b89b125a459cb468f/src/libs/EsmPlugins.js):

- The import map points at `blob:` URLs. A Content Security Policy must then allow `blob:` in `script-src`, and the modules cannot be cached.
- The import map is injected late, and a document has one import map in older browsers. In embedded mode it can conflict with the host page's own import map.
- Nothing checks that a plugin was built against a compatible Vue version.

### 3.5 Tooling and tests

- Six in-house build plugins (icons, locales, SVG, exports, ESLint rules, `strip-virtua-debug`) are a heavy maintenance load for a project with one or two maintainers. `strip-virtua-debug` removes a fork's `console.log` calls at build time: the fork should be fixed, not its output patched. Icon discovery by scanning, with comment hints, is fragile.
- 143 unit tests, **10% statement coverage**. Nothing tests the message list, virtua or Lexical in a real browser, and there are no end-to-end tests. This is not enough to protect a redesign.

## 4. Proposal: converge, don't recreate

Ship a v3.0 "Vue 3 parity" release from the `vue3-20260317-all` lineage plus the `europnet-vue3` fixes, without the europnet-specific commits. Then replace parts incrementally (the strangler fig pattern), each behind a contract.

### A. Three written decisions before more code

One short decision record each:

1. **Browser baseline: Safari and iOS Safari 16.4, Chrome and Edge 111, Firefox 112** (spring 2023). Import maps, container queries, `<dialog>` and `inert` become native, and core-js can be dropped entirely.
2. **Reactivity rules for state** (B).
3. **Plugin API contract** (C).

### B. State

- Domain stores (networks, buffers, users, ui, settings) holding **plain data records**, with no behaviour-carrying classes in the reactive graph.
- Normalised data in `Map`s, with nick keys computed from each network's `CASEMAPPING`.
- Every mutation goes through a store function. **In development builds, nested records are frozen** (`Object.freeze`), so the whole "in-place mutation" class of bug becomes an immediate exception instead of a silent UI bug.
- Messages stay outside reactivity in a ring buffer, with one reactive version counter per buffer.
- No Pinia on hot paths. Pinia is worth considering for ui and settings, for devtools and for `$onAction` as an interception point for plugins.
- State scoped to the app (`provide`/`inject`) instead of a global singleton on `window`. This is a prerequisite for the library build and for multiple instances.

### C. Plugin API v3

Replace "every internal module is public" with two tiers:

- **Stable extension points, versioned with semver and covered by contract tests**: registries (commands, message renderers, startup screens, settings panels, tabs), hooks (`beforeSend`, `onMessage` with a mutable payload) and named slots.
- **A controlled escape hatch**:
  - `kiwi.components.replace('UserBox', Comp)`, resolved **at render time** through a component registry (for example `<KiwiSlot name="UserBox">`);
  - `kiwi.services.replace('emojiProvider', impl)` for a closed list of injected services.

This removes the need for the Babel transform and the 91-module registry, restores tree-shaking, and no longer depends on the bundler. If the inventory of published plugins shows that some need it, `__kiwiReplace` can stay as a deprecated compatibility layer in v3.0.

Keep the ES module loading and import maps from the prototype, with two changes:

- emit the `vue` and `kiwiirc` re-export modules as real files at build time, instead of `blob:` URLs, so they are cacheable and CSP-friendly;
- have each plugin declare the Vue and Kiwi version ranges it supports.

Inventory the published plugins, and port three of them as acceptance tests, as the revised prompt asks.

### D. Build

Once module replacement no longer depends on the bundler, the main argument against Vite is gone and the move is low risk.

- Load the Vue template compiler only when a plugin uses a string template (`registerRuntimeCompiler`).
- Split Lexical, settings, the MediaViewer and locales into lazy chunks.
- Initial entry budget: **200 KB gzip at most, enforced in CI**.
- Import icons explicitly: no scanning, no comment hints.

### E. Tests

- Vitest for logic.
- **Vitest browser mode** for virtua, Lexical and theme CSS.
- Playwright with a mock IRC server, plus Ergo in CI for protocol behaviour.
- Coverage targets on the critical modules (state, message parser, `Html2Irc`, plugin API) rather than one global percentage.
- axe in CI from the first day, with no accessibility regression allowed, even if the full WCAG 2.2 audit moves to v3.x.

### F. Working with AI agents

- Pull requests of about 800 changed lines at most, one concern each.
- Agents write, a human reviews and merges.
- A one-page brief per task, rather than a 1,600-line prompt.
- The current Vue 3 work is 170 files and about 29,500 inserted lines against `master`. That cannot be reviewed as one change, so **splitting it into a reviewable series is the first task.**

### G. v3.0 scope

**v3.0:**

- feature parity with the current application;
- Vue 3 throughout, with no `@vue/compat`;
- plugin API v3, with its three reference plugins;
- the performance budgets met;
- the cheap pain points: ignore, part, disconnect, scroll to bottom.

**v3.x:** Stream and Bubbles layouts, the three new themes, the CSS token redesign, the MediaViewer popout, the library build, IRCv3 beyond what is supported today, full RTL support.
