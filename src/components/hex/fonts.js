import { useConfig, useGame } from "@/hooks";
import { resolveFontRole } from "@/util/fonts";

// The fonts of the text of a hex. A field of the game beats the font role of
// the config, which beats the default.
//   names  the names of cities and towns: the title role, a serif
//   labels the labels of cities and the costs: the label role, bold display
export const useHexFonts = () => {
  const { config } = useConfig();
  const game = useGame();
  const info = game?.info ?? {};
  const title = resolveFontRole(config.fonts, "title");
  const label = resolveFontRole(config.fonts, "label");

  return {
    name: {
      fontFamily: info.nameFontFamily ?? title.fontFamily ?? "serif",
      fontWeight: info.nameFontWeight ?? title.fontWeight ?? "bold",
      fontStyle: title.fontStyle,
      // In the 150 unit frame of a hex
      fontSize: info.nameFontSize ?? 9,
    },
    label: {
      fontFamily: label.fontFamily ?? "display",
      fontWeight: label.fontWeight ?? "bold",
      fontStyle: label.fontStyle,
    },
  };
};
