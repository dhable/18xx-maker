import { WIDTH } from "@/util/hex";

// Where the terrain glyphs sit: low in the hex, under a town and its name
export const GLYPH_Y = 0.29 * WIDTH;

// Two little peaks, the big one on the left
export const MountainGlyph = ({ fill }) => {
  const u = WIDTH / 150;
  return (
    <g transform={`translate(0 ${GLYPH_Y}) scale(${u})`}>
      <path d="M -13 4 L -4 -8 L 5 4 Z M 1 4 L 7 -3 L 13 4 Z" fill={fill} />
    </g>
  );
};

// A short wave: the hex has a river even when no river line is drawn in it
export const RiverGlyph = ({ stroke }) => {
  const u = WIDTH / 150;
  return (
    <g transform={`translate(0 ${GLYPH_Y}) scale(${u})`}>
      <path
        d="M -12 0 q 3 -3.5 6 0 t 6 0 t 6 0 t 6 0"
        fill="none"
        stroke={stroke}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};
