# Color Themes

Every color on a map comes from a theme. There is one, the Age of Steam theme
(`src/data/themes/maps/aos.json`), with the colors of the deluxe edition. The
_Theme_ setting of the [config panel](/docs/config) picks it. A stored config
that names a theme that is gone uses it too.

## Color names

| Name        | Used for                                                                 |
| ----------- | ------------------------------------------------------------------------ |
| `plain`     | plain land and river hexes                                               |
| `outline`   | the outline of plain land                                                |
| `mountain`  | mountain hexes                                                           |
| `water`     | water hexes                                                              |
| `river`     | river lines and the wave of a river hex                                  |
| `paper`     | the paper of the frame, and the background by default                    |
| `cream`     | the circle of a city, the dot of a town, cost boxes                      |
| `parchment` | the band of a light city, the rule and labels of a dark city, city names |
| `bronze`    | the band of a dark city, the rule and labels of a light city             |
| `red`       | goods color                                                              |
| `blue`      | goods color                                                              |
| `yellow`    | goods color                                                              |
| `purple`    | goods color                                                              |
| `black`     | goods color                                                              |
| `hexside`   | hexside lines                                                            |
| `ink`       | text, the rule of the frame, a goods color that is no color              |
| `white`     | text on dark colors                                                      |

Other hexes get an outline in a darker shade of their own fill, and the glyph
of a mountain is a lighter shade of the mountain color.

## Theme files

A theme is a `name` and a `colors` object, validated by the
[theme schema](https://18xx-maker.com/schemas/theme.schema.json):

```json
{
  "name": "My Theme",
  "colors": {
    "plain": "#92c384",
    "water": "#5a9196",
    "ink": "#2a2420"
  }
}
```

Colors are hex strings (`#fff`, `#ffffff`, `#ffffff80`) or `rgb(1,2,3)` with no
spaces. A theme in `src/data/themes/maps` is picked up automatically, and the
file name (without `.json`) is its id. A theme is used on its own, so it must
define every name above: copy `aos.json` and edit it. Run `pnpm validate` to
check your file.

## Colors in a game file

A game can add its own colors and change those of the theme with its `colors`
field:

```json
{
  "colors": {
    "lavender": "#ae86aa",
    "water": "#4cb2d7"
  }
}
```

Wherever a game file takes a color (the `color` of a hex, the goods `color` of
a city, the `background` of a map, the `color` of a hexside line), it is a name
of the theme or of the game's `colors`, or any CSS color. A hex can then use
`"color": "lavender"`.
