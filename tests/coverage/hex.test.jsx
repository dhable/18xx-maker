import { describe, expect, it } from "vitest";

import { CAP_HEIGHT } from "@/components/hex/ArcText";
import { CITY, NAME_SCALE } from "@/components/hex/City";
import Hex, { hexColors, terrainOf } from "@/components/hex/Hex";

import { mapThemes } from "@/data";
import { WIDTH } from "@/util/hex";

import { all, attr, drawSvg, one } from "@tests/support/render.jsx";

const aos = mapThemes.aos.colors;
const LAYERS = ["fill", "outline", "river", "content"];

// A hex with every layer, the way the map draws it
const drawHex = (hex, options) =>
  drawSvg(
    <>
      {LAYERS.map((layer) => (
        <Hex key={layer} hex={{ hexes: ["A1"], ...hex }} layer={layer} />
      ))}
    </>,
    options,
  );

const polygons = (svg) => all(svg, "polygon");
const texts = (svg) => all(svg, "text").map((t) => t.textContent);

describe("hex terrain", () => {
  it("fills plain land with an outline of the theme", async () => {
    const svg = await drawHex({});
    const [fill, outline] = polygons(svg);
    expect(fill).toHaveAttribute("fill", aos.plain);
    expect(fill).not.toHaveAttribute("stroke");
    expect(outline).toHaveAttribute("fill", "none");
    expect(outline).toHaveAttribute("stroke", aos.outline);
  });

  it("strokes water in its own color and gives it no outline", async () => {
    const svg = await drawHex({ terrain: "water" });
    const shapes = polygons(svg);
    expect(shapes).toHaveLength(1);
    expect(shapes[0]).toHaveAttribute("fill", aos.water);
    expect(shapes[0]).toHaveAttribute("stroke", aos.water);
  });

  it("draws a mountain glyph lighter than the mountain", async () => {
    const svg = await drawHex({ terrain: "mountain" });
    const [fill, outline] = polygons(svg);
    expect(fill).toHaveAttribute("fill", aos.mountain);
    // A darker outline of its own color
    expect(outline.getAttribute("stroke")).not.toBe(aos.outline);
    const glyph = one(svg, "path");
    expect(glyph.getAttribute("fill")).not.toBe(aos.mountain);
  });

  it("draws a wave in a river hex with no river line", async () => {
    const svg = await drawHex({ terrain: "river" });
    expect(polygons(svg)[0]).toHaveAttribute("fill", aos.plain);
    expect(attr(svg, "path", "stroke")).toEqual([aos.river]);

    const withLine = await drawHex({ terrain: "river", river: [[1, 4]] });
    // The line, no wave
    expect(all(withLine, "path")).toHaveLength(1);
  });

  it("draws every river line, and skips one with a bad end", async () => {
    const svg = await drawHex({
      river: [[1, 4], [2, "center"], [3, 9], "nope"],
    });
    const paths = all(svg, "g[stroke] > path");
    expect(paths.map((p) => p.getAttribute("d"))).toEqual([
      "M 0 75 C 0 33.75 0 -33.75 0 -75",
      expect.stringMatching(/ L 0 0$/),
    ]);
    expect(one(svg, "g[stroke]")).toHaveAttribute("stroke", aos.river);
  });

  it("is plain for an unknown terrain or an 18xx terrain list", () => {
    expect(terrainOf({ terrain: "swamp" })).toBe("plain");
    expect(terrainOf({ terrain: [{ type: "mountain" }] })).toBe("plain");
    expect(terrainOf(undefined)).toBe("plain");
  });
});

describe("hex colors", () => {
  it("fills the hex with a CSS color, a theme color or a game color", async () => {
    const pink = await drawHex({ color: "#ea8c83" });
    expect(polygons(pink)[0]).toHaveAttribute("fill", "#ea8c83");

    const named = await drawHex({ color: "water" });
    expect(polygons(named)[0]).toHaveAttribute("fill", aos.water);
    // Not water terrain: it keeps an outline, a darker shade of the fill
    expect(polygons(named)).toHaveLength(2);

    // 18Test names lavender in its colors
    const game = await drawHex({ color: "lavender" });
    expect(polygons(game)[0]).toHaveAttribute("fill", "#ae86aa");
  });

  it("ignores a color that is neither", () => {
    const colors = { plain: "#0f0", outline: "#070" };
    expect(hexColors(colors, { color: "offboard" })).toEqual({
      terrain: "plain",
      fill: "#0f0",
      outline: "#070",
    });
    // A color of its own has a darker shade of it as its outline
    expect(hexColors(colors, { color: "#123456" }).outline).toBe("#0b2034");
  });

  it("follows the game's colors over the theme", async () => {
    const svg = await drawHex(
      {},
      {
        game: {
          meta: { id: "x", slug: "x", type: "bundled" },
          info: { title: "x" },
          colors: { plain: "#010203" },
        },
      },
    );
    expect(polygons(svg)[0]).toHaveAttribute("fill", "#010203");
  });
});

describe("hex cities", () => {
  it("draws a light city like a light New City tile", async () => {
    const svg = await drawHex({
      name: "Pittsburgh",
      city: { color: "purple", label: "4" },
    });
    // The band is the whole hex, the goods inside it with the rule around
    const band = polygons(svg)[2];
    expect(band).toHaveAttribute("fill", aos.parchment);
    const goods = one(svg, "path");
    expect(goods).toHaveAttribute("fill", aos.purple);
    expect(goods).toHaveAttribute("stroke", aos.bronze);
    expect(one(svg, "circle")).toHaveAttribute("fill", aos.cream);
    // Labels in bronze in the tabs, names in parchment, top and bottom
    expect(texts(svg)).toEqual(["4", "Pittsburgh", "4", "Pittsburgh"]);
    expect(attr(svg, "text", "fill")).toEqual([
      aos.bronze,
      aos.parchment,
      aos.bronze,
      aos.parchment,
    ]);
    expect(all(svg, "g[transform='rotate(180)']")).toHaveLength(1);
    // The names follow the circle
    expect(all(svg, "textPath")).toHaveLength(2);
  });

  it("writes the label upright on the top edge and turned on the bottom", async () => {
    const svg = await drawHex({ city: { color: "red", label: "B" } });
    const [top, bottom] = all(svg, "text");
    // The top label is above the center, not turned
    expect(Number(top.getAttribute("y"))).toBeLessThan(0);
    expect(top.closest("g[transform='rotate(180)']")).toBeNull();
    // The bottom one is the same label turned around the center
    expect(bottom.closest("g[transform='rotate(180)']")).not.toBeNull();
    expect(bottom).toHaveAttribute("y", top.getAttribute("y"));
  });

  it("draws a dark city with a bronze band and a parchment rule", async () => {
    const svg = await drawHex({
      city: { color: "black", label: "A", scheme: "dark" },
    });
    expect(polygons(svg)[2]).toHaveAttribute("fill", aos.bronze);
    expect(one(svg, "path")).toHaveAttribute("stroke", aos.parchment);
    all(svg, "text").forEach((text) =>
      expect(text).toHaveAttribute("fill", aos.parchment),
    );
    // No name, no path for it
    expect(all(svg, "textPath")).toHaveLength(0);
  });

  it("writes the name in parchment on every goods color", async () => {
    for (const color of ["red", "yellow", "blue", "purple", "black"]) {
      const svg = await drawHex({ name: "Ely", city: { color } });
      expect(attr(svg, "text", "fill")).toEqual([aos.parchment, aos.parchment]);
    }
  });

  it("takes a CSS goods color and draws no label box without a label", async () => {
    const svg = await drawHex({ city: { color: "#123456" } });
    expect(one(svg, "path")).toHaveAttribute("fill", "#123456");
    expect(all(svg, "text")).toHaveLength(0);
  });

  it("draws a goods color that is no color in ink", async () => {
    const svg = await drawHex({ city: { color: "plaid" } });
    expect(one(svg, "path")).toHaveAttribute("fill", aos.ink);
  });

  it("covers the terrain glyph", async () => {
    const svg = await drawHex({
      terrain: "mountain",
      city: { color: "blue", label: "1" },
    });
    // Only the outline of the goods, no glyph
    expect(all(svg, "path")).toHaveLength(1);
  });

  it("makes a long name smaller", async () => {
    const size = async (name) =>
      Number(
        one(
          await drawHex({ name, city: { color: "red" } }),
          "text",
        ).getAttribute("font-size"),
      );
    // The default name has the cap height of the tiles, 7.5% of the width
    const ely = await size("Ely");
    expect(ely).toBeCloseTo((0.075 * WIDTH) / CAP_HEIGHT, 3);
    expect(ely).toBeCloseTo(9 * NAME_SCALE, 3);
    // The longest name fits the arc between the tabs at a smaller size
    const long = await size("Llanfairpwllgwyngyll");
    expect(long).toBeLessThan(ely);
    const arc = ((CITY.circle + CITY.nameGap) * Math.PI * 120) / 180;
    expect(20 * 0.55 * long).toBeLessThanOrEqual(arc);
  });

  it("uses the name fonts of the game", async () => {
    const svg = await drawHex(
      { name: "Erie", town: true },
      {
        game: {
          meta: { id: "x", slug: "x", type: "bundled" },
          info: {
            title: "x",
            nameFontFamily: "Georgia",
            nameFontWeight: "normal",
            nameFontSize: 10,
          },
        },
      },
    );
    const text = one(svg, "text");
    expect(text).toHaveAttribute("font-family", "Georgia");
    expect(text).toHaveAttribute("font-weight", "normal");
    // A town name is a bit smaller than the name of a city
    expect(text).toHaveAttribute("font-size", "8.5");
  });
});

describe("hex towns, names and costs", () => {
  it("draws a cream dot with the name above and below", async () => {
    const svg = await drawHex({ town: true, name: "Wheeling" });
    expect(one(svg, "circle")).toHaveAttribute("fill", aos.cream);
    expect(texts(svg)).toEqual(["Wheeling", "Wheeling"]);
    // The name follows the dot under it, counterclockwise
    expect(one(svg, "defs path")).toHaveAttribute(
      "d",
      expect.stringContaining(" 0 0 0 "),
    );
  });

  it("writes the name of a hex with no city or town across it", async () => {
    const svg = await drawHex({ terrain: "water", name: "Lake Erie" });
    expect(one(svg, "text")).toHaveAttribute("font-style", "italic");
    expect(texts(svg)).toEqual(["Lake Erie"]);
  });

  it("puts the cost in a box in a corner without a river", async () => {
    const at = async (hex) =>
      one(
        await drawHex({ cost: 3, ...hex }),
        "g[transform^='translate']",
      ).getAttribute("transform");
    // Upper left by default, past a river on its sides
    expect(await at({})).toMatch(/^translate\(-25\.5 -44\.167\)/);
    expect(await at({ river: [[3, 6]] })).toMatch(
      /^translate\(25\.5 -44\.167\)/,
    );
    expect(
      await at({
        river: [
          [1, 2],
          [3, 4],
          [5, 6],
        ],
      }),
    ).toMatch(/^translate\(-25\.5 -44\.167\)/);
    const svg = await drawHex({ cost: 12 });
    expect(texts(svg)).toEqual(["12"]);
    expect(one(svg, "rect")).toHaveAttribute("stroke", aos.ink);
  });

  it("draws no cost for an empty one", async () => {
    expect(all(await drawHex({ cost: "" }), "rect")).toHaveLength(0);
  });

  it("does not draw the elements of an 18xx hex", async () => {
    const svg = await drawHex({
      color: "yellow",
      track: [{ side: 1 }],
      cities: [{ name: { name: "Old" } }],
      values: [{ value: 20 }],
    });
    expect(texts(svg)).toEqual([]);
    // The tile color is a color of the theme (the yellow of the goods)
    expect(polygons(svg)[0]).toHaveAttribute("fill", aos.yellow);
  });

  it("draws nothing for an unknown layer", async () => {
    const svg = await drawSvg(<Hex hex={{ hexes: ["A1"] }} layer="nope" />);
    expect(svg.children).toHaveLength(1); // only <defs>
  });
});
