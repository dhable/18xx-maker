# Tiles and Hexes

The `map` of a game file is a board of hexes. This page is about what a hex
holds (`color`, `track`, `cities`, ...) and how the map is put together. The
fields are in the [game schema](https://18xx-maker.com/schemas/game.schema.json),
and the hex definition it uses is in
[tiles.defs.json](https://18xx-maker.com/schemas/tiles.defs.json).

## Hexes of the Map

`map` holds the hexes of the board. Its `hexes` is a list of hex definitions.
Each definition has a `color` and a list of coordinates in `hexes` that it
applies to, so one definition can paint many hexes:

```json
{
  "map": {
    "hexes": [
      {
        "color": "yellow",
        "track": [{ "type": "straight", "side": 1 }],
        "hexes": ["A13"]
      },
      { "color": "plain", "hexes": ["C11", "C13", "C15"] }
    ]
  }
}
```

Besides `hexes` the map takes the things drawn over it: `borders`,
`borderTexts` and `lines`, see [Borders and Lines](/docs/games/borders).

A hex definition can also set `stripeRotation`, the angle of the stripes of a
striped color such as `yellow/blue`, and `rotation`, which turns everything on
the hex.

### Half Hexes and Trimmed Maps

A map hex with `half` set to `top`, `bottom`, `left` or `right` draws only that
half, cut through its center, with a border around the part that is drawn (the
cut itself gets none). The directions are those of the page. On a map with
pointy hexes `top` and `bottom` cut through the middle of two sides, `left` and
`right` from corner to corner; on a map with `"orientation": "horizontal"` it
is the other way round. Only the hex is cut: things drawn past its edge, like
its id, a name or a route bonus, are not.

`trim` on the map cuts half a row or column off the edges of the map, for a map
that goes on on another board. It takes `top`, `bottom`, `left` and `right`,
each `true` or `false`. The page gets smaller by the half hex, and the hexes
along that edge are drawn as halves, as if each had a `half` of its own. The
edges are those of the page, also on a horizontal map. A hex that has its own
`half` too keeps only what both leave (two halves that share nothing leave
nothing). A `removeBorders` on a hex works as before on the part that is
drawn.

```json
{
  "map": {
    "trim": { "bottom": true },
    "hexes": [{ "color": "plain", "half": "left", "hexes": ["A1"] }]
  }
}
```

## One Map or Many

`map` can be one object, or a list of objects for a game with several maps or
map variations. The list is numbered from 0, and the map selector in the toolbar
chooses which one is shown. Each item can have:

- **`name`** is the name in the selector. For a map other than the first it is
  also printed under the title of the game on the map.
- **`title: false`** leaves the title of the game off this map.
- **`copy`** is the number of another map in the list. This map starts with the
  hexes, `borderTexts`, `borders` and `lines` of that map and adds its own.
- **`remove`** is a list of coordinates. It takes those hexes out of the copied
  map. It is only used together with `copy`.
- **`trim`** is described under [Half Hexes and Trimmed Maps](#half-hexes-and-trimmed-maps).
  A map that uses `copy` keeps the `trim` of the copied map, and sets an edge
  again (`false` puts the half back).

A variation that is the first map with a few changes:

```json
{
  "map": [
    {
      "name": "Standard",
      "hexes": [{ "color": "plain", "hexes": ["A1", "A3"] }]
    },
    {
      "name": "Variant",
      "copy": 0,
      "remove": ["A3"],
      "hexes": [{ "color": "water", "hexes": ["A5"] }]
    }
  ]
}
```

Everything that exports the map (`--variation` on the command line) works on
one map at a time, see [Exporting](/docs/games/exports).

## Elements

These fields of a hex draw something on it. Every one takes a list. They can be
[positioned](/docs/games/positioning) the same way (with `angle`, `percent`,
`mid`, `side` and so on), and by default 18xx Maker places them for you. Borders
at the edges of hexes and the borders of the map are in
[Borders and Lines](/docs/games/borders).

| Element                                 | What it draws                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `track`                                 | Track between sides of the hex: `sharp`, `gentle`, `straight` and others, in the gauge you choose |
| `cities`                                | Cities, with their size, and the companies whose home they are (a white token with the name)      |
| `towns`                                 | Towns (the small dits)                                                                            |
| `centerTowns`                           | A town in the middle of a piece of track                                                          |
| `mediumCities`                          | A city between a town and a city in size                                                          |
| `boomtowns`                             | A boomtown                                                                                        |
| `offBoardRevenue`                       | The revenue boxes of an off board hex, with a value for each phase                                |
| `values`                                | A number, such as the revenue of a city                                                           |
| `names`                                 | The name of a place                                                                               |
| `labels`                                | A letter or short text such as `NY`                                                               |
| `icons`                                 | An icon from `src/data/icons`                                                                     |
| `shapes`                                | Plain shapes, with optional text                                                                  |
| `terrain`                               | Terrain such as mountains or water, with its cost                                                 |
| `bridges`, `tunnels`, `tunnelEntrances` | The cost of a bridge or tunnel, and where a tunnel enters                                         |
| `borders`                               | A colored border on a side of the hex, `strokeWidth` sets its thickness                           |
| `removeBorders`                         | Removes the border drawn on the listed sides of the hex                                           |
| `half`                                  | Draws only the `top`, `bottom`, `left` or `right` half of a hex of the map                        |
| `divides`                               | A line that divides the hex                                                                       |
| `companies`                             | A company label on the hex, such as the home of a company                                         |
| `tokens`                                | A token placed on the hex                                                                         |
| `goods`                                 | A goods marker                                                                                    |
| `industries`                            | An industry marker with a top and a bottom value                                                  |
| `routeBonuses`                          | A route bonus value                                                                               |

A field the table does not describe well is described in the schema, and each
field has a description there.

## Examples

`src/data/games/18Test.json` is the fixture game and has an example of the
elements above. [Your First Game](/docs/games/first-game) shows a small game
with a map.
