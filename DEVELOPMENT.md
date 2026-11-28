# 18xx Maker Development

> [!WARNING]
> The easiest way to start using 18xx-maker is by using the
> [app](https://github.com/18xx-maker/18xx-maker/releases) or the
> [website](https://18xx-maker.com). These instructions are **ONLY** if you want
> to develop on 18xx Maker itself. You can find [more
> documentation](https://18xx-maker.com/docs) on general usage in the help
> section of the website.

> [!IMPORTANT]
> These docs assume an understanding of development practices and using a
> terminal and command line programs. If you are interested in development but
> don't meet this requirement please ask for help in [the 18xx Maker
> Discord](https://discord.gg/gcYvAjYYfw).

## Installation

You can develop on 18xx Maker on your local computer or by using Docker. We only
recommend using Docker if you already have a good understanding of software
development using it. Documentation about using the Docker images is available
in
[docker/README.md](https://github.com/18xx-maker/18xx-maker/blob/main/docker/README.md)

### Prerequisites

In order to develop on 18xx Maker you need [git](https://git-scm.com/),
[NodeJS](https://nodejs.org), and [pnpM](https://pnpm.io/). Git is the tool we
use to store and version the source code. NodeJS is a javascript runtime that
lets you run javascript on your computer. pnpM is a package manager for NodeJS
that lets you install all of the dependencies for this project. You can follow
the directions from these projects for [installing
git](https://git-scm.com/downloads), [installing
NodeJS](https://nodejs.org/en/download/), and [installing
pnpM](https://pnpm.io/installation).

> [!TIP]
> I personally use [macOS](https://www.apple.com/macos/) as my main development
> environment. I use [nodenv](https://github.com/nodenv/nodenv) to manage my
> node versions locally and I install [git](https://git-scm.com/downloads/mac)
> and [pnpm](https://pnpm.io/installation#using-homebrew) from
> [homebrew](https://brew.sh/).

> [!WARNING]
> You should be able to use Node's built in package manager
> [npm](https://www.npmjs.com) or [yarn](https://classic.yarnpkg.com) but their
> usage is not supported.

### Running the development site

The first step is checking out the code:

```shell
# Move to a relevant folder and download the source code
git clone git@github.com:18xx-maker/18xx-maker.git
```

> [!TIP]
> If you want to make contributions to 18xx Maker you should probably create
> your own Github
> [fork](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks)
> and hack on that, sending us a pull request with your changes when you are
> ready.

Now from the newly created `18xx-maker` folder you can install the dependencies
and start a development build of the site:

```shell
# Install the dependencies
pnpm install

# Install the browser used by the tests (once)
pnpm exec playwright install chromium --only-shell

# Run the development site (http://localhost:3000, it does not open a browser)
pnpm start
```

> [!IMPORTANT]
> Anytime you update the site's code (from git or from downloading a new zip)
> you should run `pnpm install` again to update your dependencies.

## Scripts

These are the package.json scripts that you should know:

```shell
# Start the development versions of the site, app, or storybook site. The site
# (http://localhost:3000) and storybook (http://localhost:6006) do not open a
# browser, open the address yourself:
pnpm start
pnpm start:app
pnpm start:sb
```

The following scripts are all run for you on relevant files as part of git
commit hooks, and in CI. They are here if you want or need to run them manually:

```shell
# Run the tests in watch mode (requires the Playwright chromium install
# from the setup steps above)
pnpm test

# Run the tests once, and update the print output snapshots (see below)
pnpm test:run -u

# CI also enforces a 95% statement coverage floor on src/state; run
# CI=1 pnpm test:run to reproduce it locally
CI=1 pnpm test:run

# Run the end to end tests against the built site (see below)
pnpm build
pnpm test:e2e

# Export a game from the built site (see src/cli/README.md), and compare
# Playwright's own capture with the shared capture on Linux (see below)
pnpm maker export 18Test
node scripts/export-golden.mjs 18Test

# Every export is a pdf of the map. The one export option, variation, can also
# be set in a game file's `exports` field (src/schemas/game.schema.json,
# src/docs/games/exports.en.md). A flag wins over the game file and the game
# file over the defaults: resolveExportOptions in src/export/options.js is the
# one place that decides, for the CLI and the app.

# Run all fixing linters
pnpm fix

# Run schema validation on all data json files (18Broken is skipped, it has
# schema errors on purpose):
pnpm validate

# Optimize SVGs
pnpm svgo
```

In CI the Linux tests run in three shards whose reports are merged (the coverage
floor is checked on the merged result). Mac and Windows run only the unit tests
on pull requests, and the full suite on `main`.

`--shard` splits the test files by their run time in `tests/timings.json`
(`scripts/durationSequencer.js`, the `sequence.sequencer` of
`vitest.config.js`), longest first into the shard with the least time, so the
shards take about as long as each other. A file missing from it counts as the
median. Refresh it when shards drift apart in CI or after adding, splitting or
renaming slow test files. CI writes no JSON report (the Linux shards upload
blob reports, kept for a day), so either run the suite locally, or download the
shard blob artifacts into one folder and merge them into a JSON report first:

```shell
# Run the whole suite with the JSON reporter and write tests/timings.json
node scripts/test-timings.mjs
# Or write it from an existing vitest JSON report (the one argument)
node scripts/test-timings.mjs report.json
# Make a JSON report from downloaded CI shard blobs (put them in .vitest/blob/)
pnpm exec vitest --merge-reports --reporter=json --outputFile=report.json
```

There are the commands to preview and build the production versions of the site,
app and storybook site:

```shell
# Preview the production builds
pnpm preview
pnpm preview:app

# Treemap of the production bundle
pnpm bundle

# Build the production site, electron app, or storybook site:
pnpm build
pnpm build:app
pnpm build:sb
```

### Bundle size

`pnpm bundle` opens an interactive treemap of the site build. Its per-chunk
figures are rendered (before minification) sizes. `manualChunks` in
`vite.config.js` puts ramda in its own chunk and leaves json-schema-library
(loaded by the validation) and shiki (loaded by the first code block of the
docs) in their own async chunks.

### Visual check

Snapshots cannot see how print output looks. `pnpm shot` renders one print page,
element or region of a built site (`pnpm build` first) to a PNG in `shots/`
(ignored by git), zoomed 4x by default:

```shell
pnpm shot 18Test map --clip 316,6,200,108
pnpm shot 18Test map --sel "g:has(> circle)" --scale 6
pnpm shot 18Test map --vs ../main/dist/site   # before/after side by side
```

`--vs` renders a second build (of `main`, for example) and writes `*-before.png`
and `*-compare.png` next to the new image. See the top of `scripts/shot.mjs` for
all options.

### Print output snapshots

18xx Maker's output is SVG that people print at physical sizes, so
`tests/snapshots.test.jsx` renders the map pages of 18Test (`map.html` and
`map-fonts.html`) and compares the markup to the committed files in
`tests/__snapshots__/18Test/`.
Generated ids are renumbered, long decimals are rounded to 3 places, text
measurements (`getBBox`) are stubbed to a fixed size, and the browser locale is
fixed to `en-US`, so the files do not depend on the platform or installed fonts.

If a snapshot test fails, the printed output changed. If that was intended (a
tile or atom change, for example), check the diff and update the snapshots:

```shell
pnpm test:run -u
```

Review the changed files in `tests/__snapshots__` before committing them. CI
(`CI=true`) never writes snapshots, a missing or different snapshot fails the
run. Vitest does not report snapshot files that no test writes anymore, so a
test in `tests/snapshots.test.jsx` fails and lists them: delete those files. To
lock down another game, add its slug to `tests/snapshots.test.jsx` and
run `pnpm test:run -u`.

### Make

There are also a few goals for [make](https://www.gnu.org/software/make/) that
are helpful.

```shell
# Compile the json schemas: the tile definitions, and the schemas of
# public/schemas with their text (maker compile, then maker compile publish)
# This is run automatically for you on git commit hooks
make

# Clean all generated output (from all of the build commands above)
make clean

# Remove the render folder (where the CLI creates the pdf folders)
make clean/render
```

The other make goals are all for [Docker
development](https://github.com/18xx-maker/18xx-maker/blob/main/docker/README.md)

### Dropping files onto the app

`#dropzone` in `src/components/Root.jsx` is the one drop target of the app.
`captureFiles` (`src/util/drop.js`) reads every dropped file before any await,
and `isGameDrop` checks the drop: exactly one `.json` file is a game or a config
file. Anything else shows an error alert (`alerts.dropGameOnly`). `DropOverlay`
is the dashed border shown while files are dragged over the window. Tests:
`src/util/drop.test.js`.

## End To End Tests

`e2e/*.spec.js` are [Playwright](https://playwright.dev) specs that drive the
production build of the site in headless Chromium: opening bundled games,
config persistence, loading a game from a file, the print button and an
accessibility pass with axe. They run against `dist/site` served by
`vite preview` on port 4318, so build first, and rebuild after changing any
code (the specs never see the dev server):

```shell
# Install the browser (once, shared with the vitest browser tests)
pnpm exec playwright install chromium --only-shell

pnpm build
pnpm test:e2e

# Run one spec, or tests matching a name
pnpm test:e2e e2e/load.spec.js
pnpm test:e2e -g "persist"
```

To debug, run with `--ui` (watch mode, time travel, locator picker) or
`--headed`, or step through with `PWDEBUG=1`. These need the full browser
(`pnpm exec playwright install chromium`), not the `--only-shell` headless
build used above and in CI. Failed tests in CI are retried
once and keep a trace: download the `playwright-report` artifact from the
failed run and open it with:

```shell
pnpm exec playwright show-report playwright-report
pnpm exec playwright show-trace path/to/trace.zip
```

Notes:

- The preview server listens on port 4318, or on `E2E_PORT` if set. A server
  already listening there is not reused unless `E2E_REUSE_SERVER=1`, so a
  leftover preview from another checkout is never tested by accident (the run
  fails with the port in use instead).
- Chromium has the file system access API, which opens a native file picker
  that Playwright cannot drive. `e2e/load.spec.js` covers both flows: one test
  removes `window.showOpenFilePicker` so the app uses the file input flow that
  Firefox and Safari use (saved in the origin private file system), and the
  other stubs `showOpenFilePicker` to return a handle to a real file in the
  origin private file system, so the Chromium flow and its indexedDB handle
  storage run for real.
- `e2e/a11y.spec.js` fails on serious and critical axe violations. Existing
  ones are listed per page, by rule and css selector, with reasons in its
  `KNOWN_ISSUES`; fix them and delete the
  entry (the spec fails if an entry no longer applies).
- `e2e/cli.spec.js` runs `maker export` on 18Test against the built site (it
  serves it on a free port of its own) and checks the pdf files, the custom
  images, the flags of removed formats and the `exports` of a game file.
  `pnpm test:e2e` skips it (`cli*.spec.js` is ignored in
  `playwright.config.js`); it runs only under `pnpm test:export`.
- The vitest projects only include `src/`, `tests/` and the unit tests of
  `scripts/`, so they never pick up `e2e/`.

The files of the CLI and the app have the same layout:
`<folder>/<game id>/pdf/<file>` (`formatFolder` in `src/export/names.js`,
`gameFolder` in `src/export/sink.js`). The app saves the folder of the folder
dialog as `exportFolder` in its `config.json` and opens the dialog there again
(`savedFolder` in `src/export/folder.js`, `electron/main/export.js`).

The export options are resolved in `src/export/options.js` (plain JS, used by
`maker export` and by `planExport` in `src/util/exportPlan.js`, which also gives
the export options panel its starting values). A new option goes in the `exports`
schema (with a description, a key of `src/locales/schema.en.json`, and run
`make` to publish it in `public/schemas/`), `cleanOptions`, the CLI flags (without a commander default,
or the flag would always hide the game file, and a boolean also a `--no-` flag
so that the game file can be turned off), the panel (a control that starts from
`exportDefaults`, and that can say "not set" over the game file, like every
variation), and the docs. Every option has a test for all three: the game file
sets it, a flag or a control overrides it.

`scripts/export-golden.mjs [game]` checks the shared capture
(`src/export/capture.js`, Chrome DevTools Protocol commands) against Playwright's
own calls on the built site: PDFs must have the same page count and page sizes
(and the same pages as images when `pdftoppm` is installed). Run it on Linux, where fonts and the
Chromium build make pixels comparable.

### Export tests on every OS

The real export paths, {CLI, app} x pdf, run with no mocks on Linux, macOS and
Windows in the "Export" job of CI (checks "Export Linux", "Export Mac", "Export
Windows", the ones to require). Each job builds the site and the app
(`pnpm build`, `pnpm build:app`), then runs `pnpm test:export`
(`playwright.export.config.js`, no preview server, one worker):
`e2e/export.spec.js`, `e2e/cli.spec.js` and `e2e/electron.spec.js`. In CI it
runs in two shards by spec file (`cli.spec.js`, and `electron.spec.js` with
`export.spec.js`, which compares the app with the CLI).
Linux runs it under `xvfb-run`, and the app gets `--no-sandbox` only when `CI`
is set (the runner has no setuid `chrome-sandbox`). The job is separate from
the vitest jobs, so it is not part of the coverage merge.

`e2e/export.spec.js` has the two paths as `export › cli › pdf` and
`export › app › pdf`. Each exports 18Test and reads the real files: the
`18test-map.pdf` has 1 page (`expected` in `e2e/export-files.js`). The sizes
come from the game (units and inches), not from font metrics, so no tolerance is
needed and every OS asserts the same.
The app is launched with `_electron.launch` on `dist/main` with a temp
`--user-data-dir`, and its native dialogs are replaced in the main process.

`e2e/electron.spec.js` exports 18Test from the app's options panel, shows the
folder after an export, opens the export menu from another page and saves a
copy of a bundled game. It opens real
windows, so it only runs with `E2E_ELECTRON=1`; on Linux use `xvfb-run` (and
`CI=1` to get `--no-sandbox` if Chromium's sandbox is not set up):

```shell
pnpm build && pnpm build:app
E2E_ELECTRON=1 pnpm test:export
```

The export windows load the built renderer (`dist/renderer`, `pnpm build:app`),
also in `pnpm start:app`.

## File Layout

At a high level the folder structure looks like:

```shell
.
├── bin               # CLI scripts
├── dist              # All built sites / apps end up in here
│   ├── app           # The built electron apps
│   ├── main          # The built esbuild for the main electron process
│   ├── preload       # The built esbuild for the preload file
│   ├── site          # The built esbuild for the main 18xx Maker site
│   ├── sb            # The built esbuild for the storybook site
│   └── renderer      # The built esbuild for the preload file
├── docker            # Stuff only related to docker builds
├── e2e               # Playwright end to end specs for the built site (and maker export)
├── electron          # Electron related src files
│   ├── assets        # Files that we need when building electorn
│   ├── main          # The src for the electron main process
│   └── preload       # The preload file injected into the render process
├── public            # Files that are just served statically
├── scripts           # Maintenance scripts (export-golden.mjs)
├── src
│   ├── cli           # CLI related files
│   ├── components    # React Components
│   ├── context       # React Contexts
│   ├── data          # Data files that are built into the app (games, icons, themes)
│   ├── defaults.json # Default config file values
│   ├── docs          # All help page markdowns
│   ├── export        # What a game exports (documents, names, pdf capture), used by the CLI and the app
│   ├── hooks         # React hooks
│   ├── index.jsx     # React root of the project
│   ├── locales       # The English UI strings and schema text
│   ├── routes.jsx    # Route definitions (wouter, behind src/router)
│   ├── schemas       # JSON schemas for all 18xx Maker data files
│   ├── state         # Redux state store related files
│   ├── styles        # All css files
│   └── util          # Utility helpers
└── tests             # Vitest integration tests and test helper files
```

## Storybook

`pnpm start:sb` shows the print elements of the map (atoms, hexes, tokens and
map pieces) with a Controls panel for each
story's props. The toolbar switches the map and company themes. Every story is
rendered by `tests/stories.test.jsx`, so a new story must draw an svg.

When adding a story next to a component (`Name.stories.js`):

- `parameters: { svg: true }` draws it into a hex sized svg, or
  `svg: { width, height, viewBox }` for another size. Omit it when the
  component draws its own markup.
- `parameters: { game: "18Test" }` loads a bundled game for components that
  read the game.
- Use `colorSelect()` from `.storybook/controls.js` for color props and real
  `argTypes` (selects, ranges, booleans) so every prop can be changed.
- Stories are `.js` files, so use `createElement` instead of JSX.
  Stories of the interface (`Chrome/...`, the components in
  `src/components/ui`) may be `.jsx` files. They set `parameters: { chrome: true }`
  because they are not drawn in an svg: `tests/stories.test.jsx` then checks
  that the story draws a control (a `role`, input or button) instead of an svg.
