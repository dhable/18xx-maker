import { isColor, useColor } from "@/components/Color";
import ArcText, { CAP_HEIGHT } from "@/components/hex/ArcText";
import { useHexFonts } from "@/components/hex/fonts";

import { APOTHEM, WIDTH, hexPoints } from "@/util/hex";

// Sizes as parts of the width of the hex (flat to flat)
export const CITY = {
  border: 0.04 * WIDTH,
  circle: 0.2 * WIDTH,
  label: 0.12 * WIDTH,
  nameGap: 0.025 * WIDTH,
};

// The label of a city in its box, on the bottom edge of the hex
const LabelBox = ({ label, box, text, stroke, font }) => {
  const size = CITY.label;
  const cy = APOTHEM - CITY.border / 2 - size / 2;
  const fontSize = 0.7 * size;
  return (
    <g>
      <rect
        x={-size / 2}
        y={cy - size / 2}
        width={size}
        height={size}
        rx={size / 6}
        fill={box}
        stroke={stroke}
        strokeWidth={stroke ? 1 : undefined}
      />
      <text
        fill={text}
        {...font}
        fontSize={fontSize}
        textAnchor="middle"
        x={0}
        y={cy + (CAP_HEIGHT * fontSize) / 2}
      >
        {label}
      </text>
    </g>
  );
};

// One half of the city: the label on the bottom edge and the name on the
// left of the circle, reading up. The other half is the same turned around,
// so the city reads from both sides of the table.
const Half = ({ label, name, colors, fonts }) => (
  <g>
    {label !== undefined && label !== "" && (
      <LabelBox label={label} font={fonts.label} {...colors} />
    )}
    <ArcText
      text={name}
      radius={CITY.circle + CITY.nameGap}
      from={120}
      to={240}
      font={fonts.name}
      fill={colors.name}
    />
  </g>
);

// A city: the whole hex in the color of its goods, a border inside the edge,
// a cream circle in the middle, the label on the top and bottom edges and
// the name on both sides of the circle. The light scheme has a white border
// and cream label boxes, the dark scheme dark ones.
const City = ({ city, name }) => {
  const { colors: theme, c, t } = useColor();
  const fonts = useHexFonts();
  const dark = city.scheme === "dark";

  // A goods color that is no color is drawn in ink
  const goods = isColor(theme, city.color) ? c(city.color) : c("ink");
  const cream = c("cream");
  const ink = c("ink");
  const white = c("white");

  const colors = {
    box: dark ? ink : cream,
    text: dark ? white : ink,
    stroke: dark ? undefined : ink,
    name: t(goods),
  };

  return (
    <g>
      <polygon points={hexPoints()} fill={goods} />
      <polygon
        points={hexPoints(CITY.border / 2)}
        fill="none"
        stroke={dark ? ink : white}
        strokeWidth={CITY.border}
        strokeLinejoin="round"
      />
      <circle cx={0} cy={0} r={CITY.circle} fill={cream} />
      <Half label={city.label} name={name} colors={colors} fonts={fonts} />
      <g transform="rotate(180)">
        <Half label={city.label} name={name} colors={colors} fonts={fonts} />
      </g>
    </g>
  );
};

export default City;
