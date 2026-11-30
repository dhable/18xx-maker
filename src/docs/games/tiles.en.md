# Hexes

The `map` of a game file is a board of Age of Steam hexes, drawn in the style
of the deluxe edition. This page is about what a hex holds. The map around the
hexes (the frame, the title, the background and the hexside lines) is on
[Map Frame and Hexsides](/docs/games/borders). The fields are in the
[game schema](https://18xx-maker.com/schemas/game.schema.json), under
`definitions.hex`.

## Hexes of the Map

`map.hexes` is a list of hex definitions. Each definition has a list of
coordinates in `hexes` that it applies to, so one definition can draw many
hexes that look the same:

```json
{
  "map": {
    "hexes": [
      { "hexes": ["A3", "A5", "B4", "C3"] },
      { "hexes": ["D8", "E9"], "terrain": "mountain", "cost": 4 },
      {
        "hexes": ["B4"],
        "name": "Ely",
        "city": { "color": "red", "label": "1" }
      },
      { "hexes": ["C5"], "name": "Bath", "town": true, "cost": 2 }
    ]
  }
}
```

A coordinate in more than one definition is drawn once for each, the later one
on top.

### Coordinates

Hexes are flat-top: they point left and right. The letters of a coordinate are
the columns across the page and the numbers are the rows down it. Neighbouring
columns are half a hex apart, so a column has every other number: `A1`, `A3`,
`A5` in the first column, `B2`, `B4`, `B6` in the second.

### Sides

A river line and a hexside line name the sides of a hex by number, clockwise
from the bottom:

| Side | Where       |
| ---- | ----------- |
| `1`  | bottom      |
| `2`  | lower left  |
| `3`  | upper left  |
| `4`  | top         |
| `5`  | upper right |
| `6`  | lower right |

## Fields of a Hex

| Field     | What it does                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| `hexes`   | The coordinates the definition applies to. Required                                                                |
| `terrain` | `plain` (the default), `water`, `river` or `mountain`                                                              |
| `color`   | The fill of the hex instead of the color of its terrain: a color of the [theme](/docs/games/themes) or a CSS color |
| `river`   | River lines through the hex, each a pair of ends                                                                   |
| `city`    | A city: `color` (required), `label` and `scheme`                                                                   |
| `town`    | `true` draws a town                                                                                                |
| `name`    | The name of the city or town, or of the hex itself                                                                 |
| `cost`    | A building cost, a number in a small box                                                                           |

### Terrain

- `plain` is the green land, with a thin darker outline.
- `mountain` is brown, with a small glyph of two peaks low in the hex.
- `water` has no visible outline, so neighbouring water hexes are one area,
  like the lakes of the rules that have no hexes.
- `river` is plain land with a river. It shows a small wave when the hex has no
  `river` line, so the extra cost is still visible.

A `color` changes the fill of any terrain, for maps like Blizzard of '77 or
Death Valley that color their land by region:

```json
{ "hexes": ["I3"], "color": "#ea8c83" }
```

### Rivers

`river` is a list of lines. Each line is a pair of ends, a side (`1` to `6`) or
`center`. A line curves from side to side and leaves each side square to it, so
the lines of neighbouring hexes join into one river:

```json
[
  { "hexes": ["I7"], "terrain": "river", "river": [[3, 6]] },
  { "hexes": ["J8"], "terrain": "river", "river": [[3, 1]] },
  { "hexes": ["J10"], "terrain": "river", "river": [[4, 6]] },
  { "hexes": ["C11"], "terrain": "river", "river": [[1, "center"]] }
]
```

A line to `center` is straight, for the source of a river.

### Cities

A city is drawn like a New City tile of the deluxe edition: a band along the
edge of the hex, a thin rule inside it, the color of its goods filling the
rest, and a large cream circle in the middle. The band reaches into the goods
as a rounded tab on the top and bottom edges, which holds the label.

- `color` is the goods color: `red`, `blue`, `yellow`, `purple` or `black`
  (colors of the theme), or a CSS color.
- `label` is `1` to `6` for the cities of the goods display, or `A` to `H` for
  a new city. It is written in both tabs with the top of the letter towards
  the edge: upright on the top edge, and upside down on the bottom edge, so it
  reads from both sides of the table.
- `scheme` is `light` (the default: a `parchment` band with a `bronze` rule
  and labels) or `dark` (a `bronze` band with a `parchment` rule and labels).
  The New City tiles A to D are light and E to H dark, but the map does not
  enforce it: any label can have either scheme.

The `name` of the hex is written in `parchment` around the circle, on every
goods color, on the left reading up and on the right reading down. Its cap
height is 7.5% of the width of the hex at the default `info.nameFontSize`,
like "NEW CITY" on the tiles; a long name gets smaller so it fits between the
tabs.

```json
{
  "hexes": ["H8"],
  "name": "Llanfairpwllgwyngyll",
  "city": { "color": "red", "label": "2", "scheme": "dark" }
}
```

### Towns

`"town": true` draws a cream dot in the middle of the hex, with the `name` bent
around it below, and again above turned around.

### Names

A hex with a `name` and no city or town shows the name across its middle in
italics, for a lake, a sea or a region:

```json
{ "hexes": ["G7"], "terrain": "water", "name": "Loch Test" }
```

### Costs

`cost` is a number shown in a small square box, as on the Germany map. The box
goes to the upper left corner of the hex, or to the first corner that no river
line touches.

## Removed 18xx Fields

The hexes of an 18xx map (`track`, `cities`, `towns`, `values`, `labels`,
`tokens`, `icons`, `offBoardRevenue`, `borders`, `half`, the list form of
`terrain` and the other tile elements) are no longer drawn. A game that still
has them loads and exports: each one shows on the Problems page as a removed
field, and the hex draws as plain land in its `color`.
