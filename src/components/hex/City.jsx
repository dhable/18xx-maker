import { isColor, useColor } from "@/components/Color";
import ArcText, { CAP_HEIGHT } from "@/components/hex/ArcText";
import { useHexFonts } from "@/components/hex/fonts";

import { APOTHEM, RADIUS, WIDTH, hexPoints } from "@/util/hex";

// Sizes as parts of the width of the hex (flat to flat), measured on the New
// City tiles of the deluxe edition
export const CITY = {
  // The band along every edge, and the thin rule between it and the goods
  band: 0.06 * WIDTH,
  rule: 0.01 * WIDTH,
  // The tab of the band on the top and bottom edges that holds the label:
  // its width along the edge, how far in from the edge it reaches, the
  // radius of its inner corners and of the corners where it leaves the band
  tab: 0.23 * WIDTH,
  tabDepth: 0.25 * WIDTH,
  tabCorner: 0.07 * WIDTH,
  tabFillet: 0.02 * WIDTH,
  // The cap height of the label, as a part of the depth of the tab, and how
  // narrow its letters are (a condensed face)
  labelCap: 0.5,
  labelCondense: 0.8,
  // The radius of the circle in the middle (36% of the width across)
  circle: 0.18 * WIDTH,
  nameGap: 0.025 * WIDTH,
  // The cap height of the name, like "NEW CITY" on the tiles: 7.5% of the
  // width at the default name size (info.nameFontSize, 9)
  nameCap: 0.075 * WIDTH,
};

// How much bigger a city name is than the name size of the game (9 by
// default), so the default gives the cap height of the tiles
export const NAME_SCALE = CITY.nameCap / CAP_HEIGHT / 9;

const pt = (x, y) =>
  `${Math.round(x * 1000) / 1000 + 0} ${Math.round(y * 1000) / 1000 + 0}`;

// The outline of the goods color: the hex inside the band, less the two tabs.
// It runs along the middle of the rule, which is stroked on it.
export const goodsPath = () => {
  const inset = CITY.band + CITY.rule / 2;
  const a = APOTHEM - inset;
  const r = (RADIUS * a) / APOTHEM;
  // The tab with the rule around it, so the rule is outside the tab
  const w = CITY.tab / 2 + CITY.rule / 2;
  const depth = APOTHEM - CITY.tabDepth - CITY.rule / 2;
  const c = CITY.tabCorner;
  const f = CITY.tabFillet;

  // One tab on the edge at y = -a, from left to right (s = 1), or on the edge
  // at y = a from right to left (s = -1)
  const tab = (s) => [
    `L ${pt(-s * (w + f), -s * a)}`,
    `A ${f} ${f} 0 0 1 ${pt(-s * w, -s * (a - f))}`,
    `L ${pt(-s * w, -s * (depth + c))}`,
    `A ${c} ${c} 0 0 0 ${pt(-s * (w - c), -s * depth)}`,
    `L ${pt(s * (w - c), -s * depth)}`,
    `A ${c} ${c} 0 0 0 ${pt(s * w, -s * (depth + c))}`,
    `L ${pt(s * w, -s * (a - f))}`,
    `A ${f} ${f} 0 0 1 ${pt(s * (w + f), -s * a)}`,
  ];

  return [
    `M ${pt(-r, 0)}`,
    `L ${pt(-r / 2, -a)}`,
    ...tab(1),
    `L ${pt(r / 2, -a)}`,
    `L ${pt(r, 0)}`,
    `L ${pt(r / 2, a)}`,
    ...tab(-1),
    `L ${pt(-r / 2, a)}`,
    "Z",
  ].join(" ");
};

// The label in the tab on the top edge, upright: the top of the letter
// points at the edge it sits on, like on the tiles
const Label = ({ label, fill, font }) => {
  const cap = CITY.labelCap * CITY.tabDepth;
  const fontSize = cap / CAP_HEIGHT;
  const cy = -APOTHEM + CITY.tabDepth / 2;
  return (
    <text
      fill={fill}
      {...font}
      fontSize={fontSize}
      textAnchor="middle"
      transform={`scale(${CITY.labelCondense} 1)`}
      x={0}
      y={cy + cap / 2}
    >
      {label}
    </text>
  );
};

// One half of the city: the label on the top edge and the name on the left of
// the circle, reading up. The other half is the same turned around, so the
// label on the bottom edge is upside down and the name on the right reads
// down, and the city reads from both sides of the table.
const Half = ({ label, name, colors, fonts }) => (
  <g>
    {label !== undefined && label !== "" && (
      <Label label={label} fill={colors.label} font={fonts.label} />
    )}
    <ArcText
      text={name}
      radius={CITY.circle + CITY.nameGap}
      from={120}
      to={240}
      font={{ ...fonts.name, fontSize: NAME_SCALE * fonts.name.fontSize }}
      fill={colors.name}
    />
  </g>
);

// A city, drawn like a New City tile: the hex in a band along its edge, a thin
// rule inside the band, then the color of its goods. The band reaches into the
// goods as a tab on the top and bottom edges, with the label in it. A cream
// circle sits in the middle, with the name on both sides of it in the color
// of the band. The light scheme has a parchment band, a bronze rule and
// bronze labels; the dark scheme the other way around.
const City = ({ city, name }) => {
  const { colors: theme, c } = useColor();
  const fonts = useHexFonts();
  const dark = city.scheme === "dark";

  // A goods color that is no color is drawn in ink
  const goods = isColor(theme, city.color) ? c(city.color) : c("ink");
  const parchment = c("parchment");
  const bronze = c("bronze");
  const band = dark ? bronze : parchment;
  const rule = dark ? parchment : bronze;

  const colors = { label: rule, name: parchment };

  return (
    <g>
      <polygon points={hexPoints()} fill={band} />
      <path
        d={goodsPath()}
        fill={goods}
        stroke={rule}
        strokeWidth={CITY.rule}
        strokeLinejoin="round"
      />
      <circle cx={0} cy={0} r={CITY.circle} fill={c("cream")} />
      <Half label={city.label} name={name} colors={colors} fonts={fonts} />
      <g transform="rotate(180)">
        <Half label={city.label} name={name} colors={colors} fonts={fonts} />
      </g>
    </g>
  );
};

export default City;
