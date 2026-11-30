# Age of Steam Map Maker

This is a map maker for [Age of Steam](https://boardgamegeek.com/boardgame/4098/age-of-steam)
in the style of the 2021 Deluxe edition. You write a map as a JSON file, the
app draws it, and you export a PDF that prints at the real size: a hex is
34 mm across its flats, like the hexes and New City tiles of the deluxe
board.

It is a fork of [18xx Maker](https://github.com/18xx-maker/18xx-maker) by
Christopher Giroir and contributors, cut down to one map, one PDF export and
English only. The 18xx parts (tiles, companies, markets, trains, cards, the
editors and the other export formats) are gone.

## Contents

- [Requirements and setup](#requirements-and-setup)
- [Running the app](#running-the-app)
- [Authoring a map](#authoring-a-map)
- [Map format reference](#map-format-reference)
- [Colors and the palette](#colors-and-the-palette)
- [Validating](#validating)
- [Printing and exporting PDF](#printing-and-exporting-pdf)
- [Reference material](#reference-material)
- [Development](#development)
- [License and credit](#license-and-credit)

## Requirements and setup

- [Node](https://nodejs.org) 24 or newer
- [pnpm](https://pnpm.io)
- Playwright's Chromium, for the command line export and the tests

```shell
pnpm install
pnpm exec playwright install chromium --only-shell
```

Run `pnpm install` again after pulling changes.

## Running the app

### Web app

```shell
pnpm start          # development server on http://localhost:3000 (no browser opens)
```

Or build it and serve the production build:

```shell
pnpm build          # writes dist/site
pnpm preview
```

The built-in docs are at `/docs` in the app (the source is `src/docs`).

### Desktop app (Electron)

```shell
pnpm start:app      # development app
pnpm build:app      # build the app (dist/main, dist/preload, dist/renderer)
pnpm preview:app    # run the built app
pnpm package:app    # installers for macOS, Windows and Linux in dist/app
```

The desktop app opens game files from disk, watches the open file and redraws
the map when you save it, and exports PDF files into a folder you choose.

## Authoring a map

A map is a game file: one JSON file with an `info` object and a `map`.

- **Bundled games** are the JSON files in `src/data/games`. Every file there
  is built into the app and listed on the Load Games page (`/games`); the
  file name is its id. `18Test.json` is the test map with an example of every
  feature. `18Broken.json` is invalid on purpose (it feeds the Problems page);
  do not use it as a model.
- **Your own file** can live anywhere. Open it from the Load Games page
  (_Open File_), with the `o` key, or by dropping the `.json` file on the
  window. _New Game_ on the same page writes a small starter game (a title and
  a 4 by 4 block of hexes) where you choose.
  - The desktop app watches the file: save it in your editor and the map
    redraws.
  - In Chrome and Edge the web app keeps a handle to the file; press `r` or
    _Refresh_ in the toolbar after saving.
  - Browsers without the File System API keep a copy in the browser's private
    storage; open the file again after changing it.
- The app never writes your game file. Edit it in a text editor.

To make a map part of the app, put the file in `src/data/games` (for example
`src/data/games/Riverlands.json`) and run `pnpm validate`.

## Map format reference

Every field below is checked by the game schema
(`src/schemas/game.schema.json`, published as `public/schemas/game.schema.json`).
The schema does not allow unknown fields.

### A complete small example

```json
{
  "info": {
    "title": "Riverlands",
    "designer": "You"
  },
  "colors": {
    "marsh": "#8fae7a"
  },
  "map": {
    "title": "Riverlands",
    "background": "water",
    "hexes": [
      { "hexes": ["A1", "A3", "B2", "B4", "C1", "C3", "D2", "D4"] },
      {
        "hexes": ["A5"],
        "name": "Northport",
        "city": { "color": "blue", "label": "1" }
      },
      {
        "hexes": ["D6"],
        "name": "Southgate",
        "city": { "color": "red", "label": "E", "scheme": "dark" }
      },
      { "hexes": ["C5"], "name": "Mill", "town": true, "cost": 2 },
      { "hexes": ["B6"], "terrain": "mountain", "cost": 4 },
      { "hexes": ["C7"], "terrain": "river", "river": [[4, 1]] },
      { "hexes": ["A7"], "color": "marsh", "name": "The Fens" }
    ],
    "hexsides": [{ "hex": "B4", "sides": [5, 6] }]
  }
}
```

### Top level

| Field       | Required | What it is                                                                                                   |
| ----------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `info`      | yes      | Title and fonts, see [info](#info)                                                                           |
| `map`       | no       | One map, or a list of maps (variations), see [map](#map). Without it there is nothing to draw                |
| `colors`    | no       | Your own color names, and overrides of the theme colors, see [Colors](#colors-and-the-palette)               |
| `links`     | no       | Web addresses shown on the Info page: `rules`, `bgg`, `purchase`, `license` (`http`, `https` or `mailto`)    |
| `wip`       | no       | `true` adds a work in progress note to the Info page                                                         |
| `prototype` | no       | `true` adds a prototype note to the Info page                                                                |
| `exports`   | no       | Export defaults of this game: `variation` (0 is the first map). See [Exporting](#printing-and-exporting-pdf) |
| `config`    | no       | Config settings for this game, used only when the user turns on _Allow game config_                          |

### info

| Field                                 | Default             | What it does                                                                                                                                                                              |
| ------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`                               | required            | The name of the game, and the title along the left edge of the map unless the map sets its own                                                                                            |
| `subtitle`, `designer`, `publisher`   |                     | Text on the Info page and the game list                                                                                                                                                   |
| `titleFontSize`                       | 24                  | Size of the map title, for a hex width of 150 units (it scales with the hex)                                                                                                              |
| `titleFontFamily`, `titleFontWeight`  | the title font role | Font of the map title                                                                                                                                                                     |
| `nameFontSize`                        | 9                   | The name size, for a hex width of 150 units: city names are 1.79 times it (cap height 7.5% of the hex, like the tiles), town names 0.85 times, area names this size                       |
| `nameFontFamily`, `nameFontWeight`    | the title font role | Font of city, town and area names                                                                                                                                                         |
| `mapCoordinates`                      | `numbersVertical`   | Where the coordinate labels go: `numbersVertical` or `lettersHorizontal` (the same, the default), or `numbersHorizontal`, `lettersVertical` or `reversed` (the same, the other way round) |
| `extraTotalWidth`, `extraTotalHeight` |                     | Extra room on the page around the map, in hundredths of an inch at a hex width of 150                                                                                                     |

`info.titleSize` is the old name of `titleFontSize`. It still works.

### map

`map` is one map object, or a list of them (variations, exported as one PDF
each).

| Field        | Default           | What it does                                                                                                                                   |
| ------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `hexes`      | required          | The hex definitions, see [hexes](#hexes)                                                                                                       |
| `title`      | `info.title`      | The text along the left edge of the frame, reading up. `false` writes none                                                                     |
| `frame`      | `true`            | A paper sheet with a dark rule inside its edge and the title on the left. `false` draws only the hexes                                         |
| `background` | the `paper` color | The color around the hexes inside the frame (`water` for a map in the sea). Without a frame it fills the page, and nothing is drawn when unset |
| `hexsides`   |                   | Lines along hex sides, see [hexsides](#hexsides)                                                                                               |
| `trim`       | nothing trimmed   | `{ "top": true, "bottom": true, "left": true, "right": true }` (any of them): cut half a row or column off that edge of the page               |
| `name`       |                   | The name of a variation                                                                                                                        |
| `copy`       |                   | Index of another map in the list (0 is the first) to start from: its hexes, hexsides, trim and frame                                           |
| `remove`     |                   | With `copy`: coordinates of the copied map to leave out                                                                                        |

### hexes

`map.hexes` is a list of definitions. Each definition draws every coordinate
in its `hexes` the same way, so group hexes that look alike:

```json
{ "hexes": ["D8", "E9", "B10"], "terrain": "mountain", "cost": 4 }
```

A coordinate in more than one definition is drawn once for each, the later
one on top. A coordinate in no definition is not drawn (it shows the
background).

| Field     | Values                                                | Default           | What it does                                                                                                                                                                                     |
| --------- | ----------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `hexes`   | coordinates like `"A1"`                               | required          | Where the definition applies                                                                                                                                                                     |
| `terrain` | `plain`, `water`, `river`, `mountain`                 | `plain`           | Plain is green land with a thin outline; water has no outline so water hexes merge; mountain is brown with a peak glyph; river is plain land that shows a small wave when it has no `river` line |
| `color`   | a theme color name or a CSS color                     | the terrain color | The fill instead of the terrain color (land colored by region)                                                                                                                                   |
| `river`   | list of `[end, end]`, an end is `1`-`6` or `"center"` |                   | River lines. A side to side line curves and meets the side square, so neighbouring hexes join; a line to `center` is straight (a source)                                                         |
| `city`    | object, see below                                     |                   | A city                                                                                                                                                                                           |
| `town`    | `true`                                                |                   | A town: a cream dot with the name bent around it, above and below                                                                                                                                |
| `name`    | text                                                  |                   | The name of the city or town. A hex with neither shows it across the middle in italics (a lake, a region)                                                                                        |
| `cost`    | number, 0 or more                                     |                   | A building cost in a small box, in the upper left corner or the first corner no river touches                                                                                                    |

#### city

A city is drawn like a deluxe New City tile: a band along the edge with a thin
rule inside it, the goods color filling the rest, a cream circle in the
middle, and the label in a rounded tab of the band on the top and bottom
edges. The name is written twice around the circle in parchment, on the left
reading up and on the right reading down, with the cap height of the tile lettering (7.5% of the hex width); a long name gets smaller to fit between the tabs.

| Field    | Values                                                     | Default  | What it does                                                                                                        |
| -------- | ---------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| `color`  | `red`, `blue`, `yellow`, `purple`, `black`, or a CSS color | required | The goods color. A value that is no color is drawn in `ink`                                                         |
| `label`  | `1` to `6`, or `A` to `H`                                  | none     | `1`-`6` for the goods display cities, `A`-`H` for new cities. Upright in the top tab, upside down in the bottom tab |
| `scheme` | `light`, `dark`                                            | `light`  | Light: parchment band, bronze rule and labels. Dark: bronze band, parchment rule and labels                         |

The physical New City tiles A to D are light and E to H dark. The map does not
enforce that; pick the scheme you want.

### Coordinates

Hexes are flat-top: they point left and right. The letter is the column
across the page and the number the row down it. Neighbouring columns are half
a hex apart, so a column only has every other number: `A1`, `A3`, `A5` in the
first column, `B2`, `B4`, `B6` in the second. A coordinate is one or more
capital letters and a number (`AA12` works).

### Sides

Rivers and hexsides number the sides of a hex clockwise from the bottom:

| Side | Where       |
| ---- | ----------- |
| `1`  | bottom      |
| `2`  | lower left  |
| `3`  | upper left  |
| `4`  | top         |
| `5`  | upper right |
| `6`  | lower right |

### hexsides

Lines along the sides of a hex, like region borders:

| Field   | Values                          | Default                |
| ------- | ------------------------------- | ---------------------- |
| `hex`   | a coordinate                    | required               |
| `sides` | list of `1` to `6`              | required               |
| `color` | a theme color name or CSS color | `hexside` (a dark red) |

```json
"hexsides": [{ "hex": "E7", "sides": [1, 2, 3] }, { "hex": "B8", "sides": [5, 6], "color": "ink" }]
```

### Variations, copy and remove

```json
{
  "map": [
    { "name": "Base", "hexes": [{ "hexes": ["A1", "A3", "B2"] }] },
    { "name": "Short", "copy": 0, "remove": ["A3"], "hexes": [] }
  ]
}
```

The second map starts from the first, drops `A3` and draws its own `hexes`
over the rest.

### Old and removed fields

A game that still has a field of the old 18xx format (tiles, companies,
`info.background` and so on) loads and exports: the field is ignored and the
Problems page lists it. See the Game Info and Hexes pages of the built-in docs
for the full lists.

## Colors and the palette

Every color comes from a map theme. There is one, `src/data/themes/maps/aos.json`,
with the colors of the deluxe edition measured from the printed board and
tiles. Change a color there to change it for every map, or add a game's own
`colors` to change it for one map. A color in a game file (`color` of a hex,
the goods `color` of a city, `map.background`, the `color` of a hexside) is a
name of the theme, a name of the game's `colors`, or any CSS color.

| Name                                       | Used for                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| `plain`                                    | plain land and river hexes                                               |
| `outline`                                  | the outline of plain land                                                |
| `mountain`                                 | mountain hexes                                                           |
| `water`                                    | water hexes                                                              |
| `river`                                    | river lines and the wave of a river hex                                  |
| `paper`                                    | the paper of the frame, and the background by default                    |
| `cream`                                    | the circle of a city, the dot of a town, cost boxes                      |
| `parchment`                                | the band of a light city, the rule and labels of a dark city, city names |
| `bronze`                                   | the band of a dark city, the rule and labels of a light city             |
| `red`, `blue`, `yellow`, `purple`, `black` | the goods colors                                                         |
| `hexside`                                  | hexside lines                                                            |
| `ink`                                      | text, the frame rule, a goods color that is no color                     |
| `white`                                    | text on dark fills                                                       |

```json
{
  "colors": {
    "water": "#4cb2d7",
    "marsh": "#8fae7a"
  }
}
```

A theme file must define every name above (`src/schemas/theme.schema.json`).
Colors are hex strings (`#fff`, `#ffffff`, `#ffffff80`) or `rgb(1,2,3)` with no
spaces. A new file in `src/data/themes/maps` becomes a theme you can pick in
the config panel.

## Validating

```shell
pnpm validate                         # every JSON file in src/data (and the schemas, defaults)
pnpm maker validate path/to/map.json  # one or more files of your own
```

`maker validate` works out what a file is (game, config, theme) and checks
it against that schema. A file to pass with `--config` only holds the settings
you change, so validating it on its own reports the missing settings; that
is expected.

In the app, the _Problems_ page of a game (`/games/<id>/problems`) lists schema
errors, removed fields and old field names with the place in the file.

Editors that understand JSON Schema can check and complete a game file: point
them at `public/schemas/game.schema.json` (do not put `$schema` in the file,
the game schema does not allow it).

## Printing and exporting PDF

### Size

The printed hex is 34 mm from flat side to flat side by default, the size of
the deluxe board, so the physical tiles fit the printed map. The setting is
`tiles.mapWidth`, in hundredths of an inch: 100 is 1 inch, 3.937 is 1 mm,
the default 133.858 is 34 mm. Everything on the map scales with it.

- In the app: the config panel (_Config_ in the toolbar, or `?config=true`),
  section _Maps_, _Hex Width_, in inches or mm.
- For the command line and the web build: a config file, for example
  `big-hexes.json`:

  ```json
  { "tiles": { "mapWidth": 150 } }
  ```

Print at 100 percent with no "fit to page". If your printer prints a bit too
big or small, set _Print Scale_ in the config panel (Layout); exports ignore it.

### Single page and paginated

Each map variation is exported as one PDF on a page as big as the map
(`<title>-map.pdf`). When the map does not fit on one sheet of the config's
paper (US Letter by default, set in the Layout section), it is also exported
split over sheets with cut lines (`<title>-map-paginated.pdf`). In the app,
`?paginated=true` on the map page shows the paginated version.

### From the app

- Desktop app: _Export_ in the toolbar of the map page (or `x`): export the
  PDFs, or _Export options_ to pick the variation and the folder. Files go in
  `<folder>/<game id>/pdf/`.
- Web app: the toolbar button opens the browser's print dialog for the map.

### From the command line

The command line drives the built site, so build it first:

```shell
pnpm build
pnpm maker export 18Test                       # a bundled game by id
pnpm maker export path/to/my-map.json          # a game file (validated first)
pnpm maker export my-map.json --config big-hexes.json --out prints --variation 1
pnpm maker export --all                        # every bundled game
```

| Flag                 | What it does                                                                            |
| -------------------- | --------------------------------------------------------------------------------------- |
| `--variation <n>`    | only this map variation (0 is the first), or `all`                                      |
| `--config <file>`    | a config file with the settings to change (on top of `src/config.json` if you have one) |
| `-o, --out <folder>` | where the game folders go, default `render`                                             |
| `-j, --jobs <n>`     | files captured at the same time, default 1                                              |
| `-a, --all`          | every bundled game                                                                      |
| `-d, --debug`        | serve the built site on http://localhost:9000 and wait                                  |

Output is `<out>/<game id>/pdf/<title>-map.pdf` (and `-paginated.pdf`). A game
file can set the default variation in `"exports": { "variation": 1 }`; the
flag wins. `pnpm maker help export` lists the flags. `pnpm maker print 18Test`
is a shortcut for exporting a bundled game.

## Reference material

- `src/data/games/18Test.json`: every feature of the format, drawn at
  `/games/18Test/map`.
- The built-in docs (`/docs`, source in `src/docs`): hexes, map frame and
  hexsides, themes, game info, config and export options in more detail.
- The schemas in `src/schemas` (with their text in
  `src/locales/schema.en.json`).
- Local files in the repository root that are not committed: the rules
  (`rules.pdf`), the scan of the deluxe New City tiles (`tile_scan.png`) the
  city drawing and colors were measured from, and promo images of the deluxe
  maps (`image1.webp` to `image3.webp`).

## Development

[DEVELOPMENT.md](DEVELOPMENT.md) has the scripts, the test suites, the
snapshot workflow and the layout of the code. [CLAUDE.md](CLAUDE.md) has the
conventions for changes.

## License and credit

The code is released under the [MIT License](LICENSE), from
[18xx Maker](https://github.com/18xx-maker/18xx-maker) (copyright 18xx Maker).
Age of Steam is designed by Martin Wallace; this tool is for making your own
maps, not a source of the published ones. Only print maps you have the right
to print.
