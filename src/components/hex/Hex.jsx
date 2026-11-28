import tinycolor from "tinycolor2";

import { isColor, resolveColor, useColor } from "@/components/Color";
import { CAP_HEIGHT } from "@/components/hex/ArcText";
import City from "@/components/hex/City";
import Cost from "@/components/hex/Cost";
import { MountainGlyph, RiverGlyph } from "@/components/hex/Glyphs";
import Town from "@/components/hex/Town";
import { useHexFonts } from "@/components/hex/fonts";

import { WIDTH, fitFontSize, hexPoints, riverPath } from "@/util/hex";

export const TERRAINS = ["plain", "water", "river", "mountain"];

// Line widths as parts of the width of the hex
export const LINES = {
  outline: 0.008 * WIDTH,
  // Water is stroked in its own color, so neighbouring water hexes overlap
  // and show no seam
  seam: 0.01 * WIDTH,
  river: 0.035 * WIDTH,
};

// The terrain of a hex: plain unless it is one of the others
export const terrainOf = (hex) =>
  TERRAINS.includes(hex?.terrain) ? hex.terrain : "plain";

// The fill and outline of a hex. The color of the hex (a color of the theme or
// a CSS color) beats the color of its terrain; one that is neither is ignored.
// Plain land has the outline of the theme, other colors a darker shade of
// their own, and water none (its outline is its fill).
export const hexColors = (colors, hex) => {
  const terrain = terrainOf(hex);
  const custom = isColor(colors, hex?.color)
    ? resolveColor(colors, hex.color)
    : undefined;
  const fill =
    custom ?? resolveColor(colors, terrain === "river" ? "plain" : terrain);
  const outline =
    terrain === "water"
      ? fill
      : !custom && terrain !== "mountain"
        ? resolveColor(colors, "outline")
        : tinycolor(fill).darken(8).toHexString();
  return { terrain, fill, outline };
};

// The name of a hex with no city or town (a lake, a sea, a region): straight
// across the middle, in italics
const AreaName = ({ name, fill }) => {
  const { t } = useColor();
  const { name: font } = useHexFonts();
  if (name === undefined || name === null || name === "") return null;
  const fontSize = fitFontSize(name, font.fontSize, 0.8 * WIDTH);
  return (
    <text
      fill={t(fill)}
      fontFamily={font.fontFamily}
      fontWeight="normal"
      fontStyle="italic"
      fontSize={fontSize}
      textAnchor="middle"
      x={0}
      y={(CAP_HEIGHT * fontSize) / 2}
    >
      {name}
    </text>
  );
};

const riversOf = (hex) =>
  (Array.isArray(hex?.river) ? hex.river : [])
    .map((ends) => (Array.isArray(ends) ? riverPath(ends) : undefined))
    .filter(Boolean);

// One layer of a hex, in the 150 unit frame of a hex. The map draws every hex
// one layer at a time, so a line in one hex is never covered by the fill of
// the next one:
//   fill     the color of the terrain (water stroked in its own color)
//   outline  the edge of the hex (not for water)
//   river    the river lines
//   content  the terrain glyphs, the city or town and the cost
const Hex = ({ hex, layer }) => {
  const { colors, c } = useColor();
  const { terrain, fill, outline } = hexColors(colors, hex);

  switch (layer) {
    case "fill":
      return (
        <polygon
          points={hexPoints()}
          fill={fill}
          stroke={terrain === "water" ? fill : undefined}
          strokeWidth={terrain === "water" ? LINES.seam : undefined}
          strokeLinejoin="round"
        />
      );
    case "outline":
      if (terrain === "water") return null;
      return (
        <polygon
          points={hexPoints()}
          fill="none"
          stroke={outline}
          strokeWidth={LINES.outline}
          strokeLinejoin="round"
        />
      );
    case "river": {
      const paths = riversOf(hex);
      if (paths.length === 0) return null;
      return (
        <g
          fill="none"
          stroke={c("river")}
          strokeWidth={LINES.river}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      );
    }
    case "content": {
      const city = hex.city && typeof hex.city === "object" ? hex.city : null;
      const glyph =
        !city &&
        (terrain === "mountain" ? (
          <MountainGlyph fill={tinycolor(fill).lighten(12).toHexString()} />
        ) : terrain === "river" && riversOf(hex).length === 0 ? (
          <RiverGlyph stroke={c("river")} />
        ) : null);
      const cost = hex.cost ?? null;

      return (
        <g>
          {glyph}
          {city ? (
            <City city={city} name={hex.name} />
          ) : hex.town === true ? (
            <Town name={hex.name} fill={fill} />
          ) : (
            <AreaName name={hex.name} fill={fill} />
          )}
          {cost !== null && cost !== "" && (
            <Cost cost={cost} river={hex.river} />
          )}
        </g>
      );
    }
    default:
      return null;
  }
};

export default Hex;
