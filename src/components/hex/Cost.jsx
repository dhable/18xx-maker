import { useColor } from "@/components/Color";
import { CAP_HEIGHT } from "@/components/hex/ArcText";
import { useHexFonts } from "@/components/hex/fonts";

import { WIDTH, polar } from "@/util/hex";

// The size of the box and how far from the center it is, as parts of the
// width of the hex: towards a corner, clear of a town and its names, the label
// of a city and the glyph at the bottom
export const COST = {
  size: 0.11 * WIDTH,
  distance: 0.34 * WIDTH,
};

// The corners the box can go to, by preference: upper left first
const CORNERS = [240, 300, 180, 0, 120, 60];

// The direction of the box: the first corner with no river on either of its
// sides
export const costAngle = (river) => {
  const used = new Set(
    (Array.isArray(river) ? river : []).flatMap((ends) =>
      Array.isArray(ends) ? ends : [],
    ),
  );
  const free = (corner) =>
    [corner - 30, corner + 30].every(
      (angle) => !used.has(((angle - 90 + 360) % 360) / 60 + 1),
    );
  return CORNERS.find(free) ?? CORNERS[0];
};

// The cost of building in a hex, a number in a small square box
const Cost = ({ cost, river }) => {
  const { c } = useColor();
  const { label: font } = useHexFonts();
  const size = COST.size;
  const fontSize = (String(cost).length > 1 ? 0.6 : 0.72) * size;
  const [x, y] = polar(costAngle(river), COST.distance);

  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
        fill={c("cream")}
        stroke={c("ink")}
        strokeWidth={1}
      />
      <text
        fill={c("ink")}
        {...font}
        fontSize={fontSize}
        textAnchor="middle"
        x={0}
        y={(CAP_HEIGHT * fontSize) / 2}
      >
        {cost}
      </text>
    </g>
  );
};

export default Cost;
