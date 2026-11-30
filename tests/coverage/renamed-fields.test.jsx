import { describe, expect, it } from "vitest";

import Map from "@/components/map/Map";

import defaults from "@/defaults.json";
import { useConfig, useGame } from "@/hooks";

import { drawSvg, one, withInfo } from "@tests/support/render.jsx";

// A field that was renamed keeps working under its old name, renders the same
// as the new name, and the new name wins when a game has both.

const MapView = () => {
  const { config } = useConfig();
  const game = useGame();
  return <Map name="test" game={game} config={config} />;
};

// A title font size for a hex width of 150, as drawn at the default width
const scaled = (size) => String(size * (defaults.tiles.mapWidth / 150));

// The font size of the title along the left edge of the frame
const titleSize = async (info) => {
  const svg = await drawSvg(<MapView />, { game: withInfo(info) });
  return one(svg, "text[transform*='rotate(-90)']").getAttribute("font-size");
};

describe("renamed info font sizes", () => {
  it("titleSize renders the same as titleFontSize", async () => {
    expect(await titleSize({ titleSize: 77 })).toBe(scaled(77));
    expect(await titleSize({ titleSize: 77 })).toBe(
      await titleSize({ titleFontSize: 77 }),
    );
  });

  it("titleSize loses to titleFontSize when both are set", async () => {
    expect(await titleSize({ titleSize: 55, titleFontSize: 66 })).toBe(
      scaled(66),
    );
  });

  it("titleSize falls to the default for 0, titleFontSize accepts 0", async () => {
    const fallback = await titleSize({});
    // The old name falls to the default for 0, as before the rename
    expect(await titleSize({ titleSize: 0 })).toBe(fallback);
    expect(await titleSize({ titleFontSize: 0 })).toBe("0");
    // A 0 of the new name does not fall through to the old name
    expect(await titleSize({ titleSize: 9, titleFontSize: 0 })).toBe("0");
  });
});
