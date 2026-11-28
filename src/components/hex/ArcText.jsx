import { useId } from "react";

import { arcPath, fitFontSize } from "@/util/hex";

// The cap height of the fonts, as a part of the font size
export const CAP_HEIGHT = 0.7;

// Text centered on an arc around the center of the hex, from one angle to the
// other (degrees, y down), on the outside of a circle of `radius`. The glyphs
// stand with their tops to the left of the way the arc runs: clockwise (`to`
// larger than `from`) the arc is the baseline and the tops point away from the
// center; counterclockwise the tops point at the center, so the baseline is a
// cap height further out. Long text gets smaller so it fits on the arc.
const ArcText = ({ text, radius, from, to, font, fill }) => {
  const id = `arc${useId().replace(/:/g, "")}`;
  if (text === undefined || text === null || text === "") return null;

  const sweep = (Math.PI * Math.abs(to - from)) / 180;
  const fontSize = fitFontSize(text, font.fontSize, 0.92 * radius * sweep);
  const baseline = to > from ? radius : radius + CAP_HEIGHT * fontSize;

  return (
    <>
      <defs>
        <path id={id} d={arcPath(baseline, from, to)} />
      </defs>
      <text
        fill={fill}
        fontFamily={font.fontFamily}
        fontWeight={font.fontWeight}
        fontStyle={font.fontStyle}
        fontSize={fontSize}
        textAnchor="middle"
      >
        <textPath href={`#${id}`} startOffset="50%">
          {text}
        </textPath>
      </text>
    </>
  );
};

export default ArcText;
