import { useColor } from "@/components/Color";

import { isSide, sideCorners } from "@/util/hex";
import { toCoords } from "@/util/map";

// The width of a hexside line as a part of the hex width: three times the
// outline of a hex
export const HEXSIDE_WIDTH = 0.024;

// Lines along sides of hexes (a border between regions), in the color of the
// line or the hexside color of the theme
const Hexsides = ({ data }) => {
  const { c } = useColor();

  const hexsides = Array.isArray(data.hexsides) ? data.hexsides : [];
  return hexsides.flatMap((hexside, i) => {
    const coords =
      typeof hexside?.hex === "string" ? toCoords(hexside.hex) : null;
    if (!coords) return [];
    const [x, y] = coords;
    const cx = data.hexX(x, y);
    const cy = data.hexY(x, y);
    const at = ([px, py]) => `${cx + px * data.scale} ${cy + py * data.scale}`;
    const d = (Array.isArray(hexside.sides) ? hexside.sides : [])
      .filter(isSide)
      .map((side) => {
        const [a, b] = sideCorners(side);
        return `M ${at(a)} L ${at(b)}`;
      })
      .join(" ");
    if (!d) return [];
    return [
      <path
        key={`hexside-${i}`}
        d={d}
        fill="none"
        stroke={c(hexside.color) ?? c("hexside")}
        strokeWidth={HEXSIDE_WIDTH * data.hexWidth}
        strokeLinecap="round"
      />,
    ];
  });
};

export default Hexsides;
