# Your first game file

A game is one JSON file that describes a map. Only `info.title` is required by
the [game schema](/docs/games/schemas). The other top level keys are optional:

| Key         | What it holds                                                      |
| ----------- | ------------------------------------------------------------------ |
| `info`      | the title, designer and map wide fonts                             |
| `map`       | the hexes of the map, or a list of maps for map variations         |
| `colors`    | colors of the game, by name                                        |
| `links`     | links to the rules, a license, where to buy it and Board Game Geek |
| `config`    | config the game sets for itself, see [Config](/docs/config)        |
| `exports`   | how the game exports, see [Export options](/docs/games/exports)    |
| `wip`       | `true` shows a banner that the game is a work in progress          |
| `prototype` | `true` shows a banner that the game is a prototype                 |

A game with a `map` has a Map page. Older 18xx game files can still have
companies, trains, a stock market, track and the other parts of a full 18xx
game: they are ignored, and the Problems page lists them as removed.

## A small starter

This file validates and has a small map with two cities, a town and a
mountain. Save it as `my-game.json`:

```json
{
  "info": {
    "title": "My First Map",
    "designer": "Me"
  },
  "wip": true,
  "map": {
    "hexes": [
      { "hexes": ["A1", "A5", "B2", "B4", "C1", "C5"] },
      {
        "hexes": ["A3"],
        "name": "Alphaville",
        "city": { "color": "red", "label": "1" }
      },
      {
        "hexes": ["C3"],
        "name": "Betaburg",
        "city": { "color": "blue", "label": "2", "scheme": "dark" }
      },
      { "hexes": ["B6"], "name": "Gamma", "town": true },
      { "hexes": ["D2", "D4"], "terrain": "mountain" }
    ]
  }
}
```

A few things to notice:

- `map.hexes` is a list of hex definitions. Each one has a list of coordinates
  it applies to, so one definition can draw many hexes. A hex is plain land
  unless it sets a `terrain`.
- Hexes are flat-top: the letters are the columns across, the numbers the rows
  down, and a column has every other number. [Hexes](/docs/games/tiles) lists
  everything a hex can hold.

## Loading and changing it

Drag the file into the window, or press `o`. [Files](/docs/files) explains what
the app and the website do with it, including how changes show up (the app
watches the file, the web page needs Refresh). Change the JSON in your editor
and reload until the map looks right.

To check a file without opening it, run the validator, which prints the path of
every problem:

```bash
pnpm maker validate my-game.json
```

## Where to go next

- Read the test game: [18Test](/games/18Test) uses most features, and its file
  is
  [src/data/games/18Test.json](https://github.com/18xx-maker/18xx-maker/blob/main/src/data/games/18Test.json).
- [Hexes](/docs/games/tiles) and
  [Game Info and Rules](/docs/games/game-info)
- [Map Frame and Hexsides](/docs/games/borders)
- [Images](/docs/games/images) and [Themes](/docs/games/themes)
- [Export Options](/docs/games/exports), to set how your game exports
- [JSON Schemas](/docs/games/schemas), which many editors can use to complete
  and check game files
- [Questions and answers](/docs/faq)
