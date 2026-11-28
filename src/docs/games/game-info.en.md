# Game Info and Rules

These are the fields of a game file around the map: the title and designer,
the links and the banners. Fields that only change how the map looks (fonts,
sizes, positions of the title, track widths) are in the
[game schema](https://18xx-maker.com/schemas/game.schema.json) under `info` and
are not repeated here. The fonts of a whole game are set in one place with the
`fonts` setting of the [config](/docs/config), which the font fields of `info`
still override.

## Info

`info` is the one object a game file cannot do without.

| Field         | What it does                                                                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`       | The name of the game: the Info page and the map title                                                                                                 |
| `subtitle`    | A second line under the title on the Info page and the map                                                                                            |
| `designer`    | The designer, on the Info page and the map                                                                                                            |
| `publisher`   | The publisher, shown as text on the Info page and in the game list. `self` shows nothing                                                              |
| `currency`    | How money is written, with a `#` where the number goes, such as `$#` or `#G`. Values on the map use it when the currency options of the config are on |
| `orientation` | `horizontal` for hexes with a flat top, `vertical` for hexes with a pointed top                                                                       |

## Links

`links` is an object of web addresses (`http`, `https` or `mailto`). The Info
page shows the ones you set: `rules` (the rules), `bgg` (the BoardGameGeek
page), `purchase` (where to buy the game) and `license` (the license of the game).

## Work in Progress and Prototype

`wip: true` and `prototype: true` each add a note to the Info page of the game,
so people who open a game that is not finished know. Neither one changes the
map.

## Which Field Feeds What

| Field                                | Used by              |
| ------------------------------------ | -------------------- |
| `info.title`, `subtitle`, `designer` | Info page, map       |
| `info.publisher`                     | Info page, game list |
| `links`                              | Info page            |
| `info.currency`                      | Values on the map    |
| `wip`, `prototype`                   | Info page            |

## Renamed Fields

These fields have a new name. A game that still has the old name keeps loading
and exporting exactly as before, and shows the old name on the Problems page as
deprecated. The old names are never removed, rename them when you like. If a
file has both names, the new one is used.

| Old name            | New name                |
| ------------------- | ----------------------- |
| `info.titleSize`    | `info.titleFontSize`    |
| `info.subtitleSize` | `info.subtitleFontSize` |
| `info.designerSize` | `info.designerFontSize` |

## Removed Fields

These fields are no longer in the schema. A game that still has one keeps
loading and exporting its map: the field is ignored and shows on the Problems
page as deprecated. Delete it from the file when you like.

- The parts of a full 18xx game: `companies`, `privates`, `trains`, `phases`,
  `stock`, `players`, `bank`, `capital`, `certLimit`, `rounds`, `turns`,
  `groups`, `tiles`, `tokens`, `tokenTypes`, `shareTypes`, `revenue` and
  `numberCards` (or `number_cards`), and `pools`, `floatPercent` and `upgrades`.
- `market`, `movement`, `players` and `roundTracker` of a map.
- `capitalization`, `mustSellInBlocks`, `marketTokens`, `extraStationTokens`
  and the company font fields (`companyFontFamily`, `companyFontSize`,
  `companyFontStyle`, `companyFontWeight`) of `info`.
- `broken`, `encoding` and `groups` of a hex and its elements.
- `bgFill` and `inverseTextColor` of a token (use `inverseLabelColor` for the
  text color of an inverse token).
- `text` and `textColor` of a token of a hex.
- `textBorderWidth` and `textBorderColor` of the text of a hex element.
