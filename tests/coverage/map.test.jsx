import { describe, expect, it } from "vitest";

import Map from "@/components/map/Map";

import { games, mapThemes } from "@/data";
import defaults from "@/defaults.json";
import { useConfig, useGame } from "@/hooks";

import { all, drawSvg, one } from "@tests/support/render.jsx";

const aos = mapThemes.aos.colors;
const base = games["18Test"];

const MapView = ({ variation }) => {
  const { config } = useConfig();
  const game = useGame();
  return <Map name="test" game={game} config={config} variation={variation} />;
};

const withMap = (map, info = {}) => ({
  ...base,
  info: { ...base.info, ...info },
  map,
});
const hexes = [{ hexes: ["A1", "A3", "B2"] }];

// Coordinate labels across the top of an "outside" coordinate map
const topLabels = (svg) =>
  all(svg, "text[font-size='16'][y='25']").map((t) => t.textContent);

// The title of the frame, along the left edge
const title = (svg) => one(svg, "text[transform*='rotate(-90)']");

describe("map coordinates", () => {
  it("puts letters across the top by default", async () => {
    const svg = await drawSvg(<MapView />, { game: withMap({ hexes }) });
    expect(topLabels(svg)).toEqual(["A", "B"]);
  });

  it.for(["reversed", "numbersHorizontal", "lettersVertical"])(
    "puts numbers across the top when %s",
    async (mapCoordinates) => {
      const svg = await drawSvg(<MapView />, {
        game: withMap({ hexes }, { mapCoordinates }),
      });
      expect(topLabels(svg)).toEqual(["1", "2"]);
    },
  );

  it("draws no coordinates for unknown settings", async () => {
    const svg = await drawSvg(<MapView />, {
      game: withMap({ hexes }, { mapCoordinates: "sideways" }),
    });
    expect(all(svg, "text[font-size='16']")).toHaveLength(0);
  });

  it("writes the coordinate in each hex for inside coordinates", async () => {
    const svg = await drawSvg(<MapView />, {
      game: withMap({ hexes }),
      config: { coords: "inside" },
    });
    expect(all(svg, "text[font-size='11']").map((t) => t.textContent)).toEqual([
      "A1",
      "A3",
      "B2",
    ]);
  });
});

describe("map frame", () => {
  it("draws the paper, the background inside the rule and the title", async () => {
    const svg = await drawSvg(<MapView />);
    const [paper, background, rule] = all(svg, "rect");
    expect(paper).toHaveAttribute("fill", aos.paper);
    expect(background).toHaveAttribute("fill", aos.water);
    expect(rule).toHaveAttribute("fill", "none");
    expect(rule).toHaveAttribute("stroke", aos.ink);
    // The title of the map wins over the title of the game
    expect(title(svg)).toHaveTextContent("TESTLAND");
  });

  it("has the paper as background and the title of the game by default", async () => {
    const svg = await drawSvg(<MapView />, { game: withMap({ hexes }) });
    expect(all(svg, "rect")[1]).toHaveAttribute("fill", aos.paper);
    expect(title(svg)).toHaveTextContent("18TEST");
  });

  it("writes no title when it is false", async () => {
    const svg = await drawSvg(<MapView />, {
      game: withMap({ hexes, title: false }),
    });
    expect(title(svg)).toBeNull();
  });

  it("draws only a background that is set without a frame", async () => {
    const none = await drawSvg(<MapView />, {
      game: withMap({ hexes, frame: false }),
    });
    expect(all(none, "rect")).toHaveLength(0);
    expect(title(none)).toBeNull();

    const sea = await drawSvg(<MapView />, {
      game: withMap({ hexes, frame: false, background: "#00f" }),
    });
    expect(all(sea, "rect")).toHaveLength(1);
    expect(one(sea, "rect")).toHaveAttribute("fill", "#00f");
  });

  it("sizes the title by the game, the old name still works", async () => {
    const size = async (info) =>
      title(
        await drawSvg(<MapView />, { game: withMap({ hexes }, info) }),
      ).getAttribute("font-size");
    // Sizes are for a hex width of 150, the title scales with the hex
    const scaled = (n) => String(n * (defaults.tiles.mapWidth / 150));
    expect(await size({})).toBe(scaled(24));
    expect(await size({ titleFontSize: 30 })).toBe(scaled(30));
    expect(await size({ titleSize: 30 })).toBe(scaled(30));
  });
});

describe("map hexsides", () => {
  it("draws the sides of a hex in the hexside color or their own", async () => {
    const svg = await drawSvg(<MapView />, {
      game: withMap({
        hexes,
        hexsides: [
          { hex: "A1", sides: [1, 2, 9] },
          { hex: "B2", sides: [4], color: "#123456" },
          { hex: "??", sides: [1] },
          { hex: "A3", sides: [] },
        ],
      }),
    });
    const lines = all(svg, "path[stroke-linecap='round'][fill='none']").filter(
      (p) => p.getAttribute("d").startsWith("M ") && !p.closest("defs"),
    );
    // Two sides of A1 in one path, one of B2
    const [a1, b2] = lines.slice(-2);
    expect(a1).toHaveAttribute("stroke", aos.hexside);
    expect(a1.getAttribute("d").match(/M /g)).toHaveLength(2);
    expect(b2).toHaveAttribute("stroke", "#123456");
  });
});

describe("a map with mistakes", () => {
  it("draws the rest of the map", async () => {
    const svg = await drawSvg(<MapView />, {
      game: withMap({
        hexes: [...hexes, { hexes: "A5" }],
        hexsides: [{ hex: 5, sides: [1] }, { hex: "A1", sides: 1 }, null],
      }),
    });
    expect(all(svg, "polygon").length).toBeGreaterThan(0);
  });

  it("draws a copy of a map that is not there as its own hexes", async () => {
    const game = withMap([{ copy: 3, hexes }]);
    const svg = await drawSvg(<MapView variation={0} />, { game });
    expect(all(svg, "polygon").length).toBeGreaterThan(0);
  });
});

describe("map layers", () => {
  it("draws all fills under all outlines under the rivers and the cities", async () => {
    const svg = await drawSvg(<MapView />);
    const layers = [...svg.children].filter(
      (g) => g.tagName === "g" && !g.getAttribute("transform"),
    );
    // The frame, then fills, outlines, rivers and contents
    const groups = layers.slice(-4);
    const count = base.map.hexes.reduce((n, h) => n + h.hexes.length, 0);
    groups.forEach((g) => expect(g.children).toHaveLength(count));
    expect(one(groups[2], "g[stroke]")).toHaveAttribute("stroke", aos.river);
    expect(all(groups[3], "circle").length).toBeGreaterThan(10);
  });
});

describe("map trim", () => {
  it("clips the hexes of the trimmed edges to their halves", async () => {
    const svg = await drawSvg(<MapView />, {
      game: withMap({ hexes, trim: { top: true } }),
    });
    // A1 is the top of the first column; B2 is not cut
    const clips = all(svg, "clipPath");
    expect(clips).toHaveLength(1);
    const clipped = all(svg, "g[clip-path]");
    // One clipped group per layer
    expect(clipped).toHaveLength(4);
    // Half a hex has fewer corners than the big square it is cut from
    expect(
      one(clips[0], "polygon").getAttribute("points").split(" "),
    ).toHaveLength(4);
  });
});

describe("map variations", () => {
  it("draws the hexes of the copied map", async () => {
    const game = withMap([
      { name: "Base", hexes },
      { name: "Short", copy: 0, remove: ["A3"], hexes: [] },
    ]);
    const count = async (variation) =>
      all(await drawSvg(<MapView variation={variation} />, { game }), "polygon")
        .length;
    expect(await count(1)).toBeLessThan(await count(0));
  });
});
