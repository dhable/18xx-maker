# Command Line

18xx Maker has a command line program, `maker`, that validates game files and
exports PDF files of their maps without opening the app.

## Requirements

The command line is part of the source code, so you need a clone of the
repository and a few tools. The steps are in
[local development](https://github.com/18xx-maker/18xx-maker/blob/main/DEVELOPMENT.md).
In short:

```shell
git clone https://github.com/18xx-maker/18xx-maker.git
cd 18xx-maker
pnpm install
pnpm exec playwright install chromium --only-shell
pnpm build
```

- Node 24 or newer and [pnpm](https://pnpm.io/installation).
- `pnpm install` installs the dependencies.
- The Chromium browser that Playwright installs is what draws the pages that
  `export` captures.
- `pnpm build` builds the site into `dist/site`, which `export` serves to
  itself. Build again after you update the code.

## Running it

Run it with pnpm or with node:

```shell
pnpm maker help
node ./bin/maker.js help
```

> [!TIP]
> To type `maker` without pnpm's own output, add an alias to your shell:
> `alias maker='pnpm --silent maker'`.

`maker help <command>` explains any command.

## Commands

| Command                   | Use                                         |
| ------------------------- | ------------------------------------------- |
| `export [options] [game]` | create the PDF files of the map of a game   |
| `print [options] [game]`  | the same as `export`, for a bundled game    |
| `validate <files...>`     | validate any 18xx Maker JSON file or schema |
| `compile`                 | compile the schemas (for developers)        |
| `help [command]`          | get help on any command                     |

### export

```shell
pnpm maker export 18Test
pnpm maker export path/to/my-game.json
pnpm maker export --all
```

A game is the id of a bundled game or the path of a game file. A game file has
to pass the game schema (the same check as `validate`). The files go in
`render/<game>/pdf`. `--out` picks another folder.

The `--variation` option is the same as the `exports` field of a game file and
the _Export options_ panel of the app. [Export options](/docs/games/exports)
explains which value wins when the built in default, the game file and your flag
disagree. A flag you leave out keeps the value of the game file, so to go
against it give the flag another value, for example `--variation all`. The
flags that are only about how the command runs are `--config <file>` (a config
file, see the [Config Panel](/docs/config)), `--out <folder>`, `--jobs <n>`
(files captured at the same time), `--all` (every bundled game) and `--debug`
(serve the site on port 9000 and wait, to look at the pages).

Custom images used in a game as `custom/<name>` are read from the folder
`<game>.assets` next to the game file. `--assets <folder>` reads them from
another folder (it must exist, and it is for one game, so not with `--all`) and
`--no-assets` uses none. The folder has the folders `icons`, `logos` and
`trains`; files that break the rules (name, type, size, more than 200 files or
10 MB) are skipped with a warning. See [Custom Images](/docs/games/images).

Exports ignore the print scale of a config: they always have the real size.
The `config` of a game file only applies when `allowGameConfig` is set in the
`--config` file or in `src/config.json`.

### print

`print` is `export` with the id of a bundled game (`18Test` when you give none).

### validate

```shell
pnpm maker validate my-game.json "src/data/games/*.json"
```

Checks every file (globs work) against the schema that fits it (see [JSON
schemas](/docs/games/schemas)) and prints each mistake with its place in the
file.

### compile

`maker compile` rebuilds the generated `tiles.defs.json` from the tile schema
sources, and `maker compile publish` writes the schemas with their text to
`public/schemas`. They are developer commands: you only need them when you
change the schemas, and `make` runs both.

## Exit codes

| Code | Meaning                                                                                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0`  | everything worked                                                                                                                                                                        |
| `1`  | `export`: some files failed (the others are still written and the failed ones are listed), `validate`: a file is not valid                                                               |
| `2`  | the command was used wrong: a game that does not exist or is not valid, a value out of range such as a `--variation` the game does not have, an unknown option, or the site is not built |
