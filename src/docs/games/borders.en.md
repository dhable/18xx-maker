# Map Frame and Hexsides

These are the fields of `map` around its hexes. The hexes themselves are on
[Hexes](/docs/games/tiles).

```json
{
  "map": {
    "title": "Testland",
    "background": "water",
    "hexes": [{ "hexes": ["A3", "B4"] }],
    "hexsides": [
      { "hex": "E7", "sides": [1, 2, 3] },
      { "hex": "B8", "sides": [5, 6], "color": "ink" }
    ]
  }
}
```

## Frame

The map is drawn on a sheet of paper with a thin dark rule inside its edge, and
the title along the left edge, reading up. `"frame": false` draws the hexes
without the paper, the rule and the title.

## Title

`title` is the text along the left edge of the frame. It is the title of the
game (`info.title`) unless the map sets its own, and `false` writes none. The
font size is `info.titleFontSize` (24 for a hex width of 150), and the font is
the title role of the [config](/docs/config).

## Background

`background` is the color around the hexes inside the frame: a color of the
[theme](/docs/games/themes) or a CSS color. It is the paper by default. With
`water` the sea fills the board, like the England map of the deluxe edition,
and water hexes merge with it. Without a frame the background fills the whole
page, and nothing is drawn when it is not set.

## Hexsides

`hexsides` draws lines along sides of hexes, like the borders between regions
on the Finland and Switzerland maps. Each item has the coordinate of a `hex`,
its `sides` (`1` bottom, `2` lower left, `3` upper left, `4` top, `5` upper
right, `6` lower right) and an optional `color`. The color is the `hexside`
color of the theme by default, a dark red.

## Trim

`trim` cuts half a row or column of hexes off the edges of the map, by the edge
of the page, for a map that is cut by the page edge or continues on another
board:

```json
{ "map": { "trim": { "top": true, "right": true }, "hexes": [] } }
```

The page gets smaller by that, and the hexes along a trimmed edge are drawn as
halves.

## Variations

`map` can also be a list of maps, the variations of a game. A map can start
from another one of the list with `copy` (its index, 0 is the first): it gets
the hexes, hexside lines, trim and frame of that map, leaves out the
coordinates in `remove`, and draws its own `hexes` over them. `name` names the
variation.

```json
{
  "map": [
    { "name": "Base", "hexes": [{ "hexes": ["A1", "A3", "B2"] }] },
    { "name": "Short", "copy": 0, "remove": ["A3"], "hexes": [] }
  ]
}
```

## Removed Fields

The `borders`, `borderTexts` and `lines` of an 18xx map are no longer drawn.
A game that still has them loads and exports, and the Problems page lists them
as removed fields.
