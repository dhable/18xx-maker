# 18xx Maker CLI

We expose some useful commands in the form of a NodeJS command line program.

The normal way to run this command is via pnpm or node directly:

```shell
# Run via pnpm
pnpm maker help

# Run via node
node ./bin/maker.js help
```

> [!TIP]
> I find it useful to create this alias so I can use the CLI directly as `maker`
> in my shell without pnpm's default output:
>
> ```shell
> alias maker='pnpm --silent maker'
> ```
>
> That way I can run commands much easier: `maker --version`

## Commands

| Command                   | Use                                         |
| ------------------------- | ------------------------------------------- |
| `compile`                 | compile JSON files                          |
| `validate <files...>`     | validate any 18xx Maker JSON file or schema |
| `export [options] [game]` | create the PDF files of a game              |
| `print [options] [game]`  | alias of `export` for a bundled game        |
| `help [command]`          | get help on any command                     |

As noted above you can always get help on any command:

```shell
# Global help
pnpm maker help

# Individual command help
pnpm maker help compile
pnpm maker help compile schemas
pnpm maker help export

# ... etc
```

## Export

`export` builds the PDF files of a game. It needs the built site (`pnpm build`)
and puts the files in `render/<game>/pdf`.

```shell
pnpm maker export <game|path.json>
```

| Option                | Use                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--docs <pages>`      | only these pages: `map,tiles,cards`                                                                                      |
| `--layouts <layouts>` | `all`: a sheet for every layout of the cards, tiles and tokens, or `current`                                             |
| `--variation <n>`     | only this map variation, `all` for every one                                                                             |
| `--config <file>`     | a config file on top of `src/config.json` (the settings to change)                                                       |
| `--assets <folder>`   | the folder with the custom images (`icons`, `logos` and `trains` folders), default `<game>.assets` next to the game file |
| `--no-assets`         | do not use custom images                                                                                                 |
| `-o, --out <folder>`  | the folder that holds the game folders, default `render`                                                                 |
| `-j, --jobs <n>`      | files captured at the same time, default 1                                                                               |
| `-a, --all`           | every bundled game                                                                                                       |
| `-d, --debug`         | serve the site on port 9000 and wait, to look at pages                                                                   |

Custom images (SVG icons and logos, PNG train images) used in a game as
`custom/<name>` are read from the folder `<game>.assets` next to the game file
(`18Test.json` has `18Test.assets/icons/star.svg`, `logos/crest.svg` and
`trains/loco.png`; the bundled games use `src/data/games/<id>.assets`). The
export prints how many images it loaded and a warning for every file it skipped
(a link, a name outside `[A-Za-z0-9][A-Za-z0-9._-]*` up to 64 characters, a file
that is no SVG or PNG, one over 512 KB (SVG) or 2 MB (PNG), more than 200 files
or 10 MB in all). `--assets` must name a folder that exists and is for one game,
not for `--all`.

The `printScale` of a config (the printer correction of the app) is ignored by
exports: they always use the real size. The `config` of a game file only
applies when `allowGameConfig` is set in the `--config` file or `src/config.json`.

### Options in the game file

Every option of the table but `--config`, `--out`, `--jobs`, `--all` and
`--debug` can be set in the game file, in its optional top level `exports`
field. The game schema checks it (`pnpm validate`, `maker validate`, and
`export` before it exports a game file).

```json
{
  "exports": {
    "docs": ["map", "cards"],
    "layouts": "all",
    "variation": 1
  }
}
```

| `exports`   | Flag          | Values                                         |
| ----------- | ------------- | ---------------------------------------------- |
| `docs`      | `--docs`      | a list of pages (`map`, `tiles`, `cards`, ...) |
| `layouts`   | `--layouts`   | `all` or `current`                             |
| `variation` | `--variation` | a map variation, 0 or more                     |

The value of an option, lowest to highest: the built in default, the `exports`
of the game file, then your own choice: the flag and the `export.allLayouts` of
the config you give with `--config` (for `layouts`). They are merged option by
option, so `--layouts all` does not drop the `docs` of the game. A flag has no
default of its own: a flag you leave out is the value of the game file. To go
against the game file, give the flag with another value: `--layouts current`
for `"layouts": "all"`, `--variation all` for a `variation`, `--docs` with the
pages you want. An `exports` that does not pass the schema (an unknown page) is
an error with exit code `2`. See the in-app page Export Options
(`src/docs/games/exports.en.md`) for more.

A game is the id of a bundled game or the path of a game file. A file must pass
the game schema (the same check as `validate`) and its name is its id. The game
and the config are given to the page, so a game that is not bundled exports like
one that is.

Exit codes: `0` all files were written, `1` some failed (the others are still
written and the failed ones are listed), `2` the command was used wrong (a game
that does not exist or is not valid, a `--variation` the game does not have,
the site is not built).
