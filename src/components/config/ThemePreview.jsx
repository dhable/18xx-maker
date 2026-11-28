import tinycolor from "tinycolor2";

import { filter, is, keys, sortBy, uniqBy } from "ramda";

import { useColor } from "@/components/Color";

const ThemePreview = () => {
  const { colors } = useColor();

  // The colors of the theme, darkest last
  const colorNames = sortBy(
    (name) => tinycolor(colors[name]).getLuminance(),
    uniqBy(
      (name) => colors[name],
      filter((name) => is(String, colors[name]), keys(colors)),
    ),
  );

  return (
    <div className="h-8 p-0 border rounded-lg overflow-hidden flex flex-row-reverse flex-auto flex-nowrap gap-0 justify-between items-center">
      {colorNames.map((color) => (
        <div
          className="grow h-8"
          key={color}
          style={{ backgroundColor: colors[color] }}
        >
          &nbsp;
        </div>
      ))}
    </div>
  );
};

export default ThemePreview;
