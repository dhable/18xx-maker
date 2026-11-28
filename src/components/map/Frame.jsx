import { useColor } from "@/components/Color";

import { useConfig, useGame } from "@/hooks";
import { resolveFontRole } from "@/util/fonts";

// The width of the rule inside the edge of the paper, as a part of the hex
// width
export const RULE_WIDTH = 0.01;

// The title along the left edge, reading up, in the band left of the hexes
export const FrameTitle = ({ data, title }) => {
  const { c } = useColor();
  const { config } = useConfig();
  const game = useGame();
  const role = resolveFontRole(config.fonts, "title");
  const info = game?.info ?? {};

  if (!title) return null;

  const fontSize =
    (info.titleFontSize ?? (info.titleSize || 24)) * (data.hexWidth / 150);
  const cy = data.inner.y + data.inner.height / 2;

  return (
    <text
      transform={`translate(${data.titleX} ${cy}) rotate(-90)`}
      fill={c("ink")}
      fontFamily={info.titleFontFamily ?? role.fontFamily ?? "serif"}
      fontWeight={info.titleFontWeight ?? role.fontWeight ?? "bold"}
      fontStyle={role.fontStyle}
      fontSize={fontSize}
      letterSpacing={fontSize * 0.15}
      textAnchor="middle"
      x={0}
      y={0.35 * fontSize}
    >
      {String(title).toUpperCase()}
    </text>
  );
};

// What is under the hexes: the paper with a rule inside its edge, and the
// background color inside the rule. Without a frame only a background that is
// set is drawn, over the whole page.
const Frame = ({ data }) => {
  const { c } = useColor();

  if (!data.frame) {
    return data.background ? (
      <rect
        x={0}
        y={0}
        width={data.totalWidth}
        height={data.totalHeight}
        fill={c(data.background)}
      />
    ) : null;
  }

  const { sheet, inner } = data;
  const rule = RULE_WIDTH * data.hexWidth;
  return (
    <g>
      <rect {...sheet} fill={c("paper")} />
      <rect {...inner} fill={c(data.background ?? "paper")} />
      <rect
        x={inner.x + rule / 2}
        y={inner.y + rule / 2}
        width={inner.width - rule}
        height={inner.height - rule}
        fill="none"
        stroke={c("ink")}
        strokeWidth={rule}
      />
    </g>
  );
};

export default Frame;
