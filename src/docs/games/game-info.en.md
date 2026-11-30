# Game Info and Rules

These are the fields of a game file around the map: the title and designer,
the links and the banners. Fields that only change how the map looks are in
the [game schema](https://18xx-maker.com/schemas/game.schema.json) under `info`
and listed below. The fonts of a whole game are set in one place with the
`fonts` setting of the [config](/docs/config), which the font fields of `info`
still override.

## Info

`info` is the one object a game file cannot do without.

| Field       | What it does                                                                             |
| ----------- | ---------------------------------------------------------------------------------------- |
| `title`     | The name of the game: the Info page, and the title of the map unless the map sets one    |
| `subtitle`  | A second line under the title on the Info page                                           |
| `designer`  | The designer, on the Info page                                                           |
| `publisher` | The publisher, shown as text on the Info page and in the game list. `self` shows nothing |

How the map looks:

| Field                                 | What it does                                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `titleFontSize`                       | The size of the title along the left edge of the frame, for a hex width of 150 (24 by default)                                            |
| `titleFontFamily`, `titleFontWeight`  | The font of the title                                                                                                                     |
| `nameFontFamily`, `nameFontWeight`    | The font of the names of cities and towns                                                                                                 |
| `nameFontSize`                        | The name size for a hex width of 150 (9 by default): city names are 1.79 times it (the lettering of the New City tiles), towns 0.85 times |
| `mapCoordinates`                      | Which of the letters and numbers of the coordinates go across the top                                                                     |
| `extraTotalWidth`, `extraTotalHeight` | Extra room on the page around the map                                                                                                     |

## Links

`links` is an object of web addresses (`http`, `https` or `mailto`). The Info
page shows the ones you set: `rules` (the rules), `bgg` (the BoardGameGeek
page), `purchase` (where to buy the game) and `license` (the license of the game).

## Work in Progress and Prototype

`wip: true` and `prototype: true` each add a note to the Info page of the game,
so people who open a game that is not finished know. Neither one changes the
map.

## Which Field Feeds What

| Field                       | Used by              |
| --------------------------- | -------------------- |
| `info.title`                | Info page, map title |
| `info.subtitle`, `designer` | Info page            |
| `info.publisher`            | Info page, game list |
| `links`                     | Info page            |
| `wip`, `prototype`          | Info page            |

## Renamed Fields

These fields have a new name. A game that still has the old name keeps loading
and exporting exactly as before, and shows the old name on the Problems page as
deprecated. The old names are never removed, rename them when you like. If a
file has both names, the new one is used.

| Old name         | New name             |
| ---------------- | -------------------- |
| `info.titleSize` | `info.titleFontSize` |

## Removed Fields

These fields are no longer in the schema. A game that still has one keeps
loading and exporting its map: the field is ignored and shows on the Problems
page as deprecated. Delete it from the file when you like.

- The parts of a full 18xx game: `companies`, `privates`, `trains`, `phases`,
  `stock`, `players`, `bank`, `capital`, `certLimit`, `rounds`, `turns`,
  `groups`, `tiles`, `tokens`, `tokenTypes`, `shareTypes`, `revenue` and
  `numberCards` (or `number_cards`), and `pools`, `floatPercent` and `upgrades`.
- `market`, `movement`, `players`, `roundTracker`, `borders`, `borderTexts`,
  `lines` and `opacity` of a map.
- The 18xx tile elements of a hex: `track`, `offBoardTrack`, `cities`,
  `towns`, `centerTowns`, `boomtowns`, `mediumCities`, `values`, `labels`,
  `names`, `tokens`, `icons`, `goods`, `industries`, `companies`, `shapes`,
  `bridges`, `tunnels`, `tunnelEntrances`, `divides`, `routeBonus`,
  `routeBonuses`, `offBoardRevenue`, `borders`, `removeBorders`, `mountain`,
  `water`, the list form of `terrain`, and `copy`, `half`, `opacity`,
  `rotation`, `rotations`, `stripeRotation`, `displayID`, `noID`, `print`,
  `quantity`, `tile`, `group` and `clipPath`. See [Hexes](/docs/games/tiles).
- These fields of `info`: `background`, `notes`, `capitalization`, `mustSellInBlocks`,
  `marketTokens`, `extraStationTokens`, the company font fields
  (`companyFontFamily`, `companyFontSize`, `companyFontStyle`,
  `companyFontWeight`), `currency`, `orientation` (hexes are always flat-top),
  `titleX`, `titleY`, `titleRotate`, the subtitle and designer font fields
  (`subtitleFontFamily`, `subtitleFontSize`, `subtitleFontWeight`,
  `subtitleSize` and the same for `designer`), the value font fields
  (`valueFontFamily`, `valueFontSize`, `valueFontWeight`), `trackWidth`,
  `trackColor`, `trackBorderColor`, `trackGauge`, `trackGaugeColor`,
  `cityWidth`, `townWidth`, `townBorderWidth`, `borderWidth` and
  `transparent`.
- These settings of the `config` of a game: `companiesTheme`,
  `companySvgLogos`, `currency`, `straightCityNames` and `tileCompanies`.
