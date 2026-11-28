// Story helpers for the svg elements. Not a story file: the stories import
// them from here.
import RoundTracker from "@/components/RoundTracker";
import Svg from "@/components/svg/Svg";

// The arrow marker the print pages get from Root
const arrow = (
  <marker
    id="arrow"
    viewBox="0 0 10 10"
    refX="8"
    refY="5"
    markerWidth="5"
    markerHeight="5"
    markerUnits="strokeWidth"
    orient="auto-start-reverse"
  >
    <path d="M 0 0 L 8 4 L 8 6 L 0 10 z" strokeLinejoin="round" />
  </marker>
);

// An svg of the given size in print units (1/100 inch) that shrinks to fit
// the canvas, for stories that compute their own size from the data
export const SizedSvg = ({ x = 0, y = 0, width, height, children }) => (
  <Svg
    width={width}
    height={height}
    viewBox={`${x} ${y} ${width} ${height}`}
    style={{ maxWidth: "100%", height: "auto" }}
    defs={arrow}
  >
    {children}
  </Svg>
);

// The round tracker with the arrow marker the print pages have
export const RoundTrackerStory = (args) => (
  <SizedSvg x={-150} y={-150} width={700} height={400}>
    <RoundTracker {...args} />
  </SizedSvg>
);
