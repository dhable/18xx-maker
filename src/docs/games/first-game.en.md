# Your first game file

A game is one JSON file that describes a map. Only `info.title` is required by
the [game schema](/docs/games/schemas). The other top level keys are optional:

| Key         | What it holds                                                      |
| ----------- | ------------------------------------------------------------------ |
| `info`      | the title, designer, currency, orientation and map wide fonts      |
| `map`       | the hexes of the map, or a list of maps for map variations         |
| `colors`    | colors of the game, by name                                        |
| `links`     | links to the rules, a license, where to buy it and Board Game Geek |
| `config`    | config the game sets for itself, see [Config](/docs/config)        |
| `exports`   | how the game exports, see [Export options](/docs/games/exports)    |
| `wip`       | `true` shows a banner that the game is a work in progress          |
| `prototype` | `true` shows a banner that the game is a prototype                 |

A game with a `map` has a Map page. Older game files can still have
companies, trains, a stock market and the other parts of a full 18xx game:
they are ignored, and the Problems page lists them as removed.

## A small starter

This file validates and has a small map with two cities. Save it as
`my-game.json`:

```json
{
  "info": {
    "title": "My First 18xx",
    "designer": "Me",
    "currency": "$#"
  },
  "wip": true,
  "map": {
    "hexes": [
      { "color": "plain", "hexes": ["A1", "B1", "C1", "B2"] },
      {
        "color": "plain",
        "cities": [{ "name": { "name": "Alphaville" }, "companies": ["AR"] }],
        "hexes": ["A2"]
      },
      {
        "color": "plain",
        "cities": [{ "name": { "name": "Betaburg" }, "companies": ["BR"] }],
        "hexes": ["C2"]
      }
    ]
  }
}
```

A few things to notice:

- `map.hexes` is a list of hex definitions. Each one has a `color` and a list of
  coordinates it applies to, so one definition can paint many hexes.
- A city's `companies` puts a home token in its space: a white token with the
  name of the company. [Tiles and Hexes](/docs/games/tiles) lists everything a
  hex can hold.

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
- [Tiles and Hexes](/docs/games/tiles) and
  [Game Info and Rules](/docs/games/game-info)
- [Map Borders & Lines](/docs/games/borders)
- [Positioning](/docs/games/positioning)
- [Images](/docs/games/images) and [Themes](/docs/games/themes)
- [Export Options](/docs/games/exports), to set how your game exports
- [JSON Schemas](/docs/games/schemas), which many editors can use to complete
  and check game files
- [Questions and answers](/docs/faq)
