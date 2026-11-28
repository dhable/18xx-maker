# Export Options

A game file can say how it is exported with an optional top level `exports`
field. These are the defaults for that game, the same options that `maker export`
has as flags and the _Export options_ panel of the app has as controls. A game
file you share then exports the way you meant it to, without anyone having to
remember the flags. Every export is a pdf.

```json
{
  "info": { "title": "My Game" },
  "exports": {
    "docs": ["map", "tiles", "cards", "tokens"],
    "layouts": "current"
  }
}
```

Every option is optional, leave out what you do not want to set.

## Options

| Option      | Flag          | Values                                                                                                                       | Default                                       |
| ----------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `docs`      | `--docs`      | a list of pages: `background`, `cards`, `charters`, `map`, `market`, `par`, `revenue`, `tile-manifest`, `tiles` and `tokens` | every page of the game                        |
| `layouts`   | `--layouts`   | `all`: a file for every layout of the cards, tiles and tokens, `current`: only the layout of the config                      | the `export.allLayouts` setting of the config |
| `variation` | `--variation` | the number of a map variation, 0 is the first (`--variation all` for every one)                                              | every variation                               |

The options that are about where and how the command runs are not part of the
game: `--out`, `--jobs`, `--all`, `--config` and `--debug` are flags only.

## Which value wins

For every option, from the lowest to the highest:

1. the built in default
2. the `exports` of the game file
3. what you choose: the flags of `maker export` and `maker print`, your own
   config (its `export.allLayouts` setting is the `layouts` option) and the
   choices in the _Export options_ panel

The options are merged one by one: `--layouts all` does not make the game
forget its `docs`.

### Overriding a game file

Every option has a flag and a control in the panel, and neither has a default of
its own: what you do not set is what the game file says. To go against the game
file:

| Option      | Flag                                         | Control in the _Export options_ panel         |
| ----------- | -------------------------------------------- | --------------------------------------------- |
| `docs`      | `--docs map,cards` (list the pages you want) | the _Documents_ checkboxes                    |
| `layouts`   | `--layouts all` or `--layouts current`       | _Every layout of a sheet_                     |
| `variation` | `--variation 0` or `--variation all`         | _Map variation_ (a game with variations only) |

The panel starts with the game file's values, and _Reset to the game's options_
brings them back after you changed them.

The pdf of the map, market, par and revenue also has a paginated version, but
only when the page does not fit on one page of your paper. There is no option
for it, and a `paginated` option left in a game file is ignored.

## Checking

The `exports` of a game are checked against the [game schema](/docs/games/schemas)
by `pnpm validate` and `maker validate`, and `maker export` refuses a game file
that does not pass it. A page that does not exist, a `layouts` that is not `all`
or `current` and any option that is not in the table are all errors, for
example:

```
invalid game  my-game.json
#/exports/layouts Value `some` at `#/exports/layouts` should be one of `["all","current"]`
```

The app does not check a game it opens. It skips an option that is not valid and
uses the next value instead.

## Examples

Only the cards and tokens:

```json
"exports": { "docs": ["cards", "tokens"] }
```

A game with variations of the map, only the second one:

```json
"exports": { "docs": ["map"], "variation": 1 }
```

Flags beat the game file. With `"docs": ["map"]` in the game file:

```bash
pnpm maker export my-game.json                    # the map
pnpm maker export my-game.json --docs map,tiles   # the map and the tiles
pnpm maker export 1889 --config my-config.json
```

The [command line](/docs/output/cli) page lists every command and flag.
