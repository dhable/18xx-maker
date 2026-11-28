import tinycolor from "tinycolor2";

import { mapThemes } from "@/data";
import { useConfig, useGame } from "@/hooks";

export const DEFAULT_THEME = "aos";

// The colors of a map theme with the game's own `colors` on top. An unknown
// theme (a stored config of an older release) is the default theme.
export const themeColors = (theme, game) => ({
  ...(mapThemes[theme] ?? mapThemes[DEFAULT_THEME]).colors,
  ...(game?.colors ?? {}),
});

// A color of the theme by name, or the value itself when it is no name of the
// theme (a CSS color). Undefined for nothing.
export const resolveColor = (colors, name) => {
  if (name === undefined || name === null || name === "") return undefined;
  const color = Object.hasOwn(colors, name) ? colors[name] : name;
  return typeof color === "string" ? color : undefined;
};

// Whether a value is a color the theme has or a CSS color
export const isColor = (colors, name) => {
  const color = resolveColor(colors, name);
  return color !== undefined && tinycolor(color).isValid();
};

// The black or white of the theme that reads best on a color
export const textColor = (colors, color) =>
  tinycolor
    .mostReadable(tinycolor(color), [
      resolveColor(colors, "white") ?? "#fff",
      resolveColor(colors, "ink") ?? "#000",
    ])
    .toHexString();

// c(name) is a color of the theme of the config (and the game), t(color) the
// text color for it
export const useColor = () => {
  const { config } = useConfig();
  const game = useGame();
  const colors = themeColors(config.theme, game);
  return {
    colors,
    c: (name) => resolveColor(colors, name),
    t: (color) => textColor(colors, color),
  };
};

const Color = ({ children }) => {
  const { c, t } = useColor();
  return <>{children(c, t)}</>;
};

export default Color;
