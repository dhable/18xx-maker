# 18xx Maker

Prototyper for 18xx maps. The real product is SVG that people print at exact
physical sizes: the map of a game, exported as PDF. Setup, scripts
and test details are in `DEVELOPMENT.md`.

## Testing

Commands (Node >= 24, pnpm; install the browser once with
`pnpm exec playwright install chromium --only-shell`):

```shell
pnpm test:run          # all vitest projects, once
pnpm test:run -u       # also update print output snapshots
CI=1 pnpm test:run     # reproduce CI (coverage floor, snapshots never written)
pnpm build && pnpm test:e2e   # Playwright against the built site (dist/site)
                              # not the CLI/export specs (pnpm test:export)
pnpm validate          # schema check of every src/data/**/*.json
```

### Full test run (what CI runs)

Run in this order before pushing; every step must pass:

```shell
pnpm install
pnpm exec playwright install chromium --only-shell   # once
pnpm pretty                                          # prettier check (pretty:fix to fix)
pnpm lint
pnpm validate
CI=1 pnpm test:run                                   # unit + component, coverage floor, no snapshot writes
pnpm build && pnpm test:e2e                          # Playwright on dist/site
pnpm build:app && pnpm build:sb                      # Electron and Storybook must compile
```

Also run `E2E_ELECTRON=1 pnpm test:export` (after `pnpm build && pnpm build:app`)
when touching `electron/`, the preload, render mode, `src/export` or `src/cli`
(`pnpm test:e2e` does not run the CLI specs). This is required before pushing,
not optional: unit tests do not catch a changed export (a changed export once
changed file sizes that the export specs assert, and only CI noticed). An
export change that alters the files (`expected` in `e2e/export-files.js`, the
checks of `e2e/cli.spec.js` and `e2e/electron.spec.js`) updates those expected
values in the same commit. In the PR description, list which of these suites you ran. CI runs
the vitest suite in 3 shards on Linux (reports merged for the coverage check);
macOS and Windows run only the unit project on PRs.

Layout (projects are defined in `test.projects` in `vitest.config.js`):

- `unit` (node): `src/**/*.test.js`: logic in `src/util` and `src/state`. No
  jsdom: a test that reads `window` or `localStorage` imports
  `tests/support/windowStub.js` first (`resetWindow` resets it); one that
  needs a real DOM is a component test.
- `component` (real Chromium via `@vitest/browser` + Playwright):
  `tests/**/*.test.jsx` and `src/**/*.test.jsx`. Component tests do not use jsdom: it
  disagrees with Node on `Request`/`AbortSignal`.
  Setup is `tests/support/setup.js`; render with `renderApp` from `tests/support/helpers.jsx`
  (real store + the app's routes on the memory router of
  `tests/support/memoryRouter.jsx`, which exposes `router.state.location`,
  `router.state.historyAction` and `router.navigate`).
- `e2e/*.spec.js`: Playwright on `vite preview` of `dist/site` (port 4318).
  Rebuild after any code change, specs never see the dev server.

Conventions:

- Print output is the contract. `tests/snapshots.test.jsx` snapshots the map
  pages of 18Test into `tests/__snapshots__/18Test/` (ids renumbered,
  decimals rounded to 3 places, `getBBox` stubbed, locale `en-US`). A React,
  Redux or UI change should change zero bytes there. Only run `-u` when an
  output change is intended, and review the snapshot diff. To cover another
  game, add its slug to `tests/snapshots.test.jsx`.
- `src/data/games/18Test.json` is the fixture game. Page roots expose
  `data-testid` hooks like `game-18Test-map`; add one when adding a page.
- **Always add an example of every new feature to `18Test.json`** (a new
  option, tile element, hex or map field, ...), so it renders on the map and
  the snapshots cover it. Extend an existing entry where one
  fits; add a new one only when the feature needs it.
- `src/data/games/18Broken.json` is invalid on purpose (schema errors and
  removed fields) so the Problems page has something to show. It is exempt
  from `pnpm validate` (`UNVALIDATED_GAMES` in `src/util/testGames.js`): never
  fix it or add it to the snapshots. `e2e/fixtures/e2e-game.json` is the same
  for the CLI: it keeps removed fields (`pools`, `discount`) so exports of
  games that still have them are covered; `pnpm validate` does not read it.
- The bundled games are only `18Test` and `18Broken`. The fields of the 18xx
  parts that were removed (companies, trains, stock, ...) are in `REMOVED` in
  `src/util/gameValidation.js`: a game that has them still loads, draws its map
  and lists them as deprecated on the Problems page.
- Every route in `routePatterns` (`src/routes.jsx`, made from what `AppRoutes` renders) needs a smoke test entry (`tests/support/routes.js`,
  `tests/support/smoke.js`).
- CI enforces a 95% statement floor on `src/state/**`. The state layer is
  pinned by `src/state/*.test.js` (reducers, thunks, root state contract,
  persisted localStorage fixture); a change to stored shape needs a migration
  test.
- Test the rendered output, not the implementation. Chrome (nav, config drawer,
  home, docs) may change in a UI overhaul; the map print page may not.
- Lefthook's pre-commit test step excludes `tests/**`; run `pnpm test:run`
  yourself before pushing.

## Visual changes

Snapshots and tests cannot see spacing, centering, size or stroke width, so
look at the output yourself before the first push. Two PRs took 8 and 2
follow-up commits on spacing and a missing border that a render would have
shown at once.

1. Build, then render the thing you changed zoomed in, with `pnpm shot`
   (`scripts/shot.mjs`, output in `shots/`, not committed):

   ```shell
   pnpm build
   pnpm shot 18Test map --clip 316,6,200,108      # a region, 4x
   pnpm shot 18Test map --sel "g:has(> circle)"   # one element
   pnpm shot 18Test map --vs /path/to/main/dist/site   # side by side
   ```

   `--vs` takes a build of `main` (build it once in another worktree) and
   writes `*-compare.png` with before and after. Open the PNG with the Read
   tool and look at it. A render you did not look at does not count.

2. Compare against the neighbours, not against your memory: put the new item
   next to an existing one in the same render (`18Test.json` has the
   examples) and check it matches.
3. Work out spacing and size from numbers (font size, cap height, the
   container size) once, instead of nudging by a pixel per commit. If a
   second look still shows a problem, change the formula, not the constant.
4. Put the before/after image in the PR description (drag it into the PR
   body) so the review is one image. If the request came without a
   reference (a screenshot, a sketch, an item to match), ask for one before
   starting.

Design checklist for map tokens and icons:

- Icons (`src/data/icons`): a 25 x 25 `viewBox="-12.5 -12.5 25 25"` centered on
  0, black `stroke="#000"` at the default width of 1 with round caps and
  joins, fills as `color-*` classes so themes can recolor them. A new icon
  gets the stroke the other icons have, and it sits in the same box.
- Token text: the label is centered on the token by its cap height, not its
  line box. With two lines, center them as one block, with the same gap
  whether the second line is above or below, and a second line smaller than
  the label (long text shrinks). Both lines keep the label's stroke and
  color rules.
- Check the longest and the shortest value in `18Test.json`, on a light and a
  dark background color, in every position the feature supports.
- Company tokens on the map (`MapCompanyToken`) are plain white with the
  company abbreviation, unless the hex gives a color or a logo (a
  `custom/<name>` logo).
- A new field also goes in the schema (see "JSON schemas"); `pnpm validate`
  fails in CI otherwise.

## Upgrade notes

- The UI is shadcn/Radix + Tailwind 4 (`src/components/ui`, theme tokens in
  `src/styles/ui.css`); MUI is gone. The app is English only and has no
  in-app editors: games are authored as JSON files (the pages are home, load,
  settings, docs and, per game, info, map and problems). Print pages (`#viewport-children`) must
  not be touched by Tailwind's preflight: the print stylesheets are
  deliberately unlayered (like the runtime `<style>` blocks of the print
  pages), so they beat every Tailwind layer, and only four element rules
  (`h1`-`h6`, `p`, `svg`, `a`) sit in the `legacy` layer so they do not beat
  the chrome's utilities. `print-pages.css` undoes the reset for print
  content. Verify real print output (PDF page counts, screenshots with print
  media) after CSS changes, snapshots cannot see CSS.
- CSS layout (`src/styles`): `index.css` is the only entry and its import
  order is load bearing (`ui.css` first, it declares the layer order; later
  unlayered rules win at equal specificity), so never reorder it. It
  imports `ui.css`, `fonts.css`, `markdown.css`, then the print pages in
  order: `shell.css` (html, body, root), `page-elements.css` (tokens, map),
  `cutlines.css`, `footer.css` and `print-pages.css` (print media, paginated
  pages, the preflight undo, print scale). Tests that need the print layout import the slices (`?raw` to inject them).
- Held back on purpose: `vite` 7 (electron-vite 5 caps at 7),
  `svgo` 3 (4 rewrites every data SVG), `playwright` pinned (the pinned
  Chromium must be installed).
- Routing is wouter, behind one module: only `src/router` imports it. The app
  reads `{ pathname, search, hash }` from `useLocation` and navigates with
  `useNavigate` (a url, `{ search }` or a number of entries). In Electron the
  location is the hash of the page (`#/games/x/map?print=true`, an anchor is a
  second `#`). Patterns are in `routePatterns` (`src/routes.jsx`), a splat is
  optional (`/games/:slug/*?`).
- Redux state uses hand-rolled `combineReducers`/`composeReducers`/`reducePath`
  (`src/state/helpers.js`). A move to `createSlice` must keep the root state
  contract test and persisted fixture passing.
- Persisted data: `src/state/storage.js` mirrors `config`, `loadedGame` and
  `settings` (theme, sidebarOpen; all optional) to localStorage (old stored
  keys, `settings.language` and `editorKeys`, still load and are ignored); loaded games
  live in IndexedDB/OPFS (`src/util/storage/idb.js`, `src/util/storage/opfs.js`). Stored user data must survive every release.
- The component tests fail on React `console.error` warnings, which is the
  early warning for React deprecations.
- Print pixel screenshots are only stable on one OS and Chromium build, so keep
  any such test Linux-only and pin the Chromium version.

## Exporting (CLI and app)

Every export is a PDF of the map (one per map variation, plus a paginated one
when the map does not fit on a page). It has one code path in `src/export`
(plain ES modules: no React, DOM, `fs` or Vite aliases, imported as
`#export/*`). The CLI (`src/cli/export*.js`, Playwright) and the app
(`electron/main`, `webContents.debugger`) only drive a browser page. Do not put
planning, naming, sizing or packaging logic in either surface.

- **Adding or changing an export option** touches all of these in one change:
  the `exports` field in `src/schemas/game.schema.json` (give it a description
  key, keep `additionalProperties: false`, run `make`), `resolveExportOptions`
  in `src/export/options.js`, a CLI flag, a control in `ExportOptions.jsx`
  (strings in `src/locales/en.json`), the docs (`src/docs/games/exports.en.md`,
  `src/docs/output/*.en.md`, `src/cli/README.md`, `DEVELOPMENT.md`) and tests.
  The one option is `variation` (`paginated` is deprecated).
- **Precedence is built-in defaults, then the game file's `exports`, then the
  user's choice** (CLI flag, user config, options panel). Never give a commander
  option a default that hides the game file, and give every option a way to turn
  it off (`--variation all`).
- **Render mode** (`getRenderInput()`, `window.__RENDER_INPUT__`) must never
  write localStorage, add recents, send analytics or call app APIs. Games are
  injected as `render:<id>`.
- **Electron IPC:** validate the sender (main window and app URL) on every
  export channel, honor an output folder only if the user chose it in the
  dialog, and keep names inside the output folder (`insideFolder`). Capture
  windows get only the minimal preload (`renderInput`), an in-memory partition,
  and blocked navigation.
- Electron's debugger has no `Page.printToPDF`; `src/export/window.js` answers
  it with `webContents.printToPDF`. Hidden windows need
  `backgroundThrottling: false`. Capture windows are `offscreen` (a device
  pixel ratio of 1 like the headless CLI).
- `capture` (`src/export/capture.js`) only knows `pdf` and throws on any other
  format.
- File names are the slugged title (`titleToFilename`); CLI output folders keep
  the game id, with the files in its `pdf` folder.

### Verifying export changes

- Print output stays the contract: snapshots must not change.
- `node scripts/export-golden.mjs 18Test` compares raw CDP capture against
  `page.pdf` (PDF page counts and sizes).
  Per-page PDF images need `pdftoppm` (Linux).
- The real export paths, {CLI, app} x pdf, are `e2e/export.spec.js`
  (`export › cli › pdf`, `export › app › pdf`), run with `e2e/cli.spec.js` and
  `e2e/electron.spec.js` by `pnpm test:export`. CI
  runs them on Linux, macOS and Windows (the "Export" job, no mocks). Locally:
  `pnpm build && pnpm build:app && E2E_ELECTRON=1 pnpm test:export`. Run after
  any change to `electron/`, the preload, render mode or export code; compiling
  is not enough (it caught bugs that unit tests with fake CDP targets missed).
- The CLI serves `dist/site` with `sirv` (`startServer` in `src/cli/util.js`,
  `single: true` so unknown routes get `index.html`). It works from a checkout
  under a dot folder (worktrees live in `.claude/worktrees`).

## JSON schemas

Schemas live in `src/schemas/` (draft-07, validated with `json-schema-library`
by `src/cli/validate.js`). `tiles.defs.json` is **generated**; never edit it.

- **Hand-edited:** `config`, `game`, `theme` (`*.schema.json`),
  `fields.schema.json` (shared field definitions:
  `position`, `font`, `text`, `svg`, `revenue`) and `tiles.src.json` (the tile
  definitions, `$id` `.../tiles.defs.json`).
- **Generated:** `src/schemas/tiles.defs.json` = `tiles.src.json` plus the
  `fields.schema.json` properties merged into the tile elements listed in the
  `elements` map in `src/cli/compile-schemas.js` (`pnpm maker compile`,
  or `make`). `game.schema.json` references it via
  `tiles.defs.json#/definitions/hex` (the hexes of the map).
- **Published copies:** `make` (`maker compile publish`) writes
  `src/schemas/{config,game,theme}.schema.json` and `tiles.defs.json`
  (`PUBLISHED` in `src/cli/compile-schemas.js`) to `public/schemas/` (what
  `$schema` URLs and editors use) with the text of the schema put in. Both the
  generated file and the `public/schemas` copies are committed; the pre-commit
  hook runs `make && pnpm validate:schemas` and restages them.
- **Schema text is keys:** every `description` (and `deprecationMessage`) in a
  source schema is a key like `schema.game.exports.variation`, never text. The
  text lives in `src/locales/schema.en.json` (a flat file of key to text).
  `compile` fails on a key without text. The UI looks the text up
  (`useSchemaText`); `resolveSchemaKeys` (`src/util/schemaKeys.js`) puts it
  back.
- `validate.js` registers each schema by `$id`; a new schema file must be
  added to `schemas` in `validate.js`, `determineSchema` (how a data file is
  matched to it) and `PUBLISHED` in `src/cli/compile-schemas.js`.

Adding to a schema:

1. Edit the source: `game.schema.json` etc. directly; a field on a tile element
   in `tiles.src.json`; a property shared by tile elements in
   `fields.schema.json` (and add the element path to `elements` in
   `compile-schemas.js` if it is a new element type). Keep
   `additionalProperties: false` and give every property a `description`
   that is a key (`schema.<file>.<path>`, like its neighbours), with its text
   in `schema.en.json` (a deprecated field also has a `deprecationMessage` key
   ending in `.deprecated`). Identical text shares one key.
2. Run `make` (compiles `tiles.defs.json`, writes `public/schemas`). Do not hand-edit or skip it: `compile-schemas.test.js`
   fails if `tiles.defs.json` or a published copy differs from a fresh compile.
3. Run `pnpm prettier --write src/schemas public/schemas src/locales` if `make` output
   needs formatting (`pnpm pretty` checks it).
4. Add or extend a fixture/test: positive and negative cases in
   `src/cli/validate.test.js` (e.g. the `exports of a game` block), and use
   the new field in `src/data/games/18Test.json` or another data file when it
   affects rendering.
5. Verify:

```shell
make                                    # compile + copy
pnpm validate:schemas                   # the schemas are valid draft-07
pnpm validate                           # every src/data/**/*.json still validates
pnpm exec vitest run --project unit src/cli   # compile-schemas + validate tests
git status public/schemas src/schemas   # generated files show up in the diff
```

Runtime consumers of a schema change (docs, export options, problems) are
listed under "Exporting" and "Translations" when the field is user facing.

### Renaming a field

An old name is never removed and a stored game is never rewritten, so a rename
is an alias. Pick the one name, the same as the equivalent fields (`...FontSize`,
camelCase), then:

1. In `game.schema.json` add the new property with a full description and keep
   the old one with `"deprecated": true`, a description that starts with
   "Deprecated, use X." and a `deprecationMessage`. The text is in
   `src/locales/schema.en.json` (the schema holds keys). Run `make`.
2. Read it inline as `new ?? old ?? default`, or `new ?? (old || default)`
   when the old reader used `||` (the old name keeps its old meaning for 0 and
   empty, the new name takes 0 and false as values, and the new name wins when
   a game has both). Match the previous default of each site.
3. Add `problems.deprecations.<key>` ("still works, rename X to Y") to
   `en.json`. The key is what `deprecatedIssues` returns: the keys of the old
   path joined by `_`, list items dropped (`info_titleSize`,
   `exports_paginated`). The
   locale test fails for a missing key.
4. Put the old name in `src/data/games/18Broken.json` and in `renames` of
   `tests/support/deprecatedGame.js` (not in `tests/support/brokenGame.js`,
   its counts are hardcoded), use the new name in `18Test.json` and migrate the
   stories and tests. Add a render test that the old name
   draws the same as the new one, that the new one wins and that 0 is a value
   (`tests/coverage/renamed-fields.test.jsx`).
5. Migrate `e2e/fixtures/e2e-game.json` to the new name.
6. Update the docs (the renamed fields table in `game-info`, and the page of
   the field). Snapshots must not change.

Known limit: `deprecatedPaths` follows `$ref`, `items` and `allOf` of the game
schema only, so `deprecated` on a field of a tile or hex (`tiles.defs.json`
refs) is ignored until it follows those refs.

## Translations

The app is English only: UI strings are in `src/locales/en.json`, the docs are
`src/docs/**/<slug>.en.md` plus `src/home/home.en.md`, and the schema text is
`src/locales/schema.en.json`.

- **Any new or changed UI string goes in `en.json`** (`src/locales/locales.test.js`
  checks the keys). Never hardcode user-visible text in the app chrome; print
  output is not translated.
- A new doc page also gets its `docs.*` title and description keys and an entry
  in the docs nav (`src/components/nav/index.jsx`); a removed page loses all
  three.
- **Schema text** (the descriptions of the JSON schemas) is in
  `src/locales/schema.en.json` (see "JSON schemas"); `locales.test.js` fails on
  a key no schema uses.
- Write docs in the repo's neutral voice.

## Docs screenshots

Images in `src/docs` live in `public/images`.

- Every image has descriptive alt text and a caption: `![alt](/images/x.png "caption")`.
  A titled image renders as a rounded, bordered figure (`DocImage` in
  `src/components/docs/Markdown.jsx`); never put the caption in the alt text.
- Annotate where it clarifies (circle the control, label parts with arrows,
  one label per thing, nothing overlapping). Crop to whole objects, never cut
  tokens or hexes at the edge.
- UI screenshots come in a theme pair, `<name>-light.png` and
  `<name>-dark.png`; reference the `-light.png` and the renderer swaps by
  theme. Capture them from the real app (Playwright, 2x) and keep the app's own
  transparent-square background across the whole image, including under the
  labels; do not pad with a flat color.
- Keep screenshots clean: equal margins on the left, right and bottom (check
  the pixels), whole objects only, and no slivers of neighboring objects at the
  edges (hide them in the capture rather than cropping through them). Generate
  the image from `scripts/docs-images.mjs`, labels included, so it can be
  reproduced.

## Commit messages

release-please builds releases and the changelog from commit subjects, so every
commit (and every PR title, since PRs are squash-merged) must follow strict
[Conventional Commits](https://www.conventionalcommits.org). A PR title is held
to the same rules as a commit message (same types, scope, `!` and lowercase
imperative description):

```text
<type>(<optional scope>): <lowercase imperative description>
```

- `<type>` must be one of the `changelog-sections` types in
  `release-please-config.json`: `feat`, `fix`, `perf`, `revert`, `chore`,
  `docs`, `style`, `refactor`, `test`, `build`, `ci`. No other types.
- Scope is optional and short, e.g. `ui`, `electron`, `cli`, `export`.
- Breaking changes use `!` after the type/scope (`feat(export)!: ...`) and a
  `BREAKING CHANGE:` footer.
- Pick the type by what ships: `feat` (new user-visible capability) and `fix`
  (bug fix) drive version bumps; use `chore`/`refactor`/`test`/`docs`/`ci`/
  `build` for everything else. Check `release-please-config.json` if the list
  above may be stale.
- release-please also reads the squash commit body (the PR description): a
  paragraph that starts with `type: text`, or such a line at the end of the
  body, followed only by trailers, becomes an extra changelog entry, and
  GitHub wraps long lines. Never write `build:app`,
  `test:run`, `fix: ...` and the like in prose or code spans; put commands in a
  fenced code block. The `PR body` workflow fails a PR that does this.
- `chore(release): v<version>` is reserved for release-please PRs.
- Subject only needs the `(#123)` PR suffix that GitHub adds on merge; do not
  add it yourself.
- **Check the body before pushing or opening a PR.** Write the PR description
  to a file and run `node scripts/check-pr-body.mjs body.md` (the CI check
  "Release notes safe" runs the same script and is the first job to fail). The
  commit-msg hook runs it on every commit body too. Do this before
  `gh pr create`, not after CI fails.

## Working in this repo

- Large work: implement phase by phase with sub-agents, commit per phase, then
  run independent correctness, security and test-gap reviews and fix their
  confirmed findings before pushing. Each fix gets a test that fails without it.
- Run `pnpm lint`, `pnpm validate`, `CI=1 pnpm test:run` and
  `pnpm build && pnpm test:e2e` before pushing.
- Commit messages and PR descriptions carry no AI attribution. PR descriptions
  list behavior changes for release notes and what was not verified (other OSes,
  packaged app, CI wiring).
- If commit signing fails with a 1Password error, ask the user to unlock it; do
  not disable signing.
