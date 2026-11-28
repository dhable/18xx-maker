import { useColor } from "@/components/Color";
import ArcText from "@/components/hex/ArcText";
import { useHexFonts } from "@/components/hex/fonts";

import { WIDTH } from "@/util/hex";

// Sizes as parts of the width of the hex (flat to flat)
export const TOWN = {
  // The dot of the deluxe boards is a good deal more than half the circle of
  // a city
  dot: 0.125 * WIDTH,
  nameGap: 0.02 * WIDTH,
  // The names are smaller than the ones of a city
  nameScale: 0.85,
};

// A town: a cream dot in the middle of the hex with the name under it, and
// again over it turned around, both bent around the dot
const Town = ({ name, fill }) => {
  const { c, t } = useColor();
  const fonts = useHexFonts();
  const font = {
    ...fonts.name,
    fontSize: TOWN.nameScale * fonts.name.fontSize,
  };
  const text = t(fill);

  const label = (
    <ArcText
      text={name}
      radius={TOWN.dot + TOWN.nameGap}
      from={160}
      to={20}
      font={font}
      fill={text}
    />
  );

  return (
    <g>
      <circle cx={0} cy={0} r={TOWN.dot} fill={c("cream")} />
      {label}
      <g transform="rotate(180)">{label}</g>
    </g>
  );
};

export default Town;
