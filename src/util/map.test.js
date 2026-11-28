import games from "@/data/games";
import * as util from "@/util/map";

describe("maxMapX", () => {
  it("should handle empty lists", () => {
    expect(util.maxMapX([])).toEqual(1);
  });

  it("should handle empty hexes", () => {
    expect(util.maxMapX([{ hexes: [] }])).toEqual(1);
  });

  it("should handle single hexes", () => {
    expect(util.maxMapX([{ hexes: [[5, 4]] }])).toEqual(5);
  });

  it("should handle double hexes", () => {
    expect(
      util.maxMapX([
        {
          hexes: [
            [5, 4],
            [10, 3],
          ],
        },
      ]),
    ).toEqual(10);
  });

  it("should handle multiple double hexes", () => {
    expect(
      util.maxMapX([
        {
          hexes: [
            [6, 5],
            [15, 7],
          ],
        },
        {
          hexes: [
            [5, 4],
            [10, 3],
          ],
        },
      ]),
    ).toEqual(15);
  });
});

describe("maxMapY", () => {
  it("should handle empty lists", () => {
    expect(util.maxMapY([])).toEqual(1);
  });

  it("should handle empty hexes", () => {
    expect(util.maxMapY([{ hexes: [] }])).toEqual(1);
  });

  it("should handle single hexes", () => {
    expect(util.maxMapY([{ hexes: [[5, 4]] }])).toEqual(4);
  });

  it("should handle double hexes", () => {
    expect(
      util.maxMapY([
        {
          hexes: [
            [5, 4],
            [10, 3],
          ],
        },
      ]),
    ).toEqual(4);
  });

  it("should handle multiple double hexes", () => {
    expect(
      util.maxMapY([
        {
          hexes: [
            [6, 5],
            [15, 7],
          ],
        },
        {
          hexes: [
            [5, 4],
            [10, 3],
          ],
        },
      ]),
    ).toEqual(7);
  });
});

describe("toAlpha", () => {
  it("should handle negatives", () => {
    expect(util.toAlpha(-1)).toEqual("");
    expect(util.toAlpha(-27)).toEqual("");
  });

  it("should handle zero", () => {
    expect(util.toAlpha(0)).toEqual("");
  });

  it("should handle low numbers", () => {
    expect(util.toAlpha(1)).toEqual("A");
    expect(util.toAlpha(4)).toEqual("D");
  });

  it("should handle slightly larger numbers", () => {
    expect(util.toAlpha(27)).toEqual("AA");
    expect(util.toAlpha(30)).toEqual("AD");
    expect(util.toAlpha(51)).toEqual("AY");
    expect(util.toAlpha(52)).toEqual("AZ");
    expect(util.toAlpha(53)).toEqual("BA");
    expect(util.toAlpha(54)).toEqual("BB");
  });
});

describe("toCoords", () => {
  it("should handle simple coords", () => {
    expect(util.toCoords("D4")).toEqual([4, 4]);
    expect(util.toCoords("E17")).toEqual([17, 5]);
  });

  it("should handle large coords", () => {
    expect(util.toCoords("AA4")).toEqual([4, 27]);
    expect(util.toCoords("AD17")).toEqual([17, 30]);
    expect(util.toCoords("AY1")).toEqual([1, 51]);
    expect(util.toCoords("AZ1")).toEqual([1, 52]);
    expect(util.toCoords("BA1")).toEqual([1, 53]);
    expect(util.toCoords("BB1")).toEqual([1, 54]);
  });
});

describe("getCoordSpace and getCoordOffset", () => {
  it("should reserve room for the chosen coordinates", () => {
    expect(util.getCoordSpace("outside")).toBe(100);
    expect(util.getCoordSpace("edge")).toBe(50);
    expect(util.getCoordSpace("none")).toBe(0);
    expect(util.getCoordOffset("outside")).toBe(50);
    expect(util.getCoordOffset("edge")).toBe(25);
    expect(util.getCoordOffset(undefined)).toBe(0);
  });
});

describe("getTotalWidth and getTotalHeight", () => {
  it("should size by hex counts", () => {
    // 18 half hex widths plus 100 of coordinates
    expect(util.getTotalWidth(17, 150, 0, 100)).toBe(1450);
    expect(util.getTotalHeight(2, 150, 0, 100)).toBeCloseTo(
      100 + 1.5 * util.HEX_RATIO * 150 + 2 * util.HEX_RATIO * 150,
    );
  });

  it("should scale extra size with the hex width", () => {
    expect(util.getTotalWidth(1, 75, 10, 0)).toBe(5 + 75);
    expect(util.getTotalHeight(1, 300, 20, 0)).toBeCloseTo(
      40 + 2 * util.HEX_RATIO * 300,
    );
  });
});

describe("getMapHexes", () => {
  const hexes = (...coords) => ({ hexes: coords });

  it("should return nothing for a map-less game", () => {
    expect(util.getMapHexes({})).toEqual([]);
  });

  it("should tag hexes with their variation", () => {
    const game = { map: [{ hexes: [hexes("A1")] }, { hexes: [hexes("B2")] }] };

    expect(util.getMapHexes(game, 1)).toEqual([
      { hexes: ["B2"], variation: 1 },
    ]);
    expect(util.getMapHexes(game)[0].variation).toBe(0);
  });

  it("should put copied hexes before the new ones", () => {
    const game = {
      map: [{ hexes: [hexes("A1")] }, { copy: 0, hexes: [hexes("B2")] }],
    };
    const result = util.getMapHexes(game, 1);

    expect(result.map((h) => [h.hexes[0], h.variation])).toEqual([
      ["A1", 0],
      ["B2", 1],
    ]);
  });

  it("should leave out the removed coordinates of a copied map", () => {
    const game = {
      map: [
        { hexes: [hexes("A1", "A3")] },
        { copy: 0, remove: ["A3"], hexes: [hexes("B2")] },
      ],
    };

    expect(util.getMapHexes(game, 1).map((h) => h.hexes)).toEqual([
      ["A1"],
      ["B2"],
    ]);
  });
});

describe("getMapHex", () => {
  it("should find the hex definition for a coordinate", () => {
    const game = {
      map: {
        hexes: [{ hexes: ["A1", "A3"] }, { color: "red", hexes: ["B2"] }],
      },
    };

    expect(util.getMapHex(game, "B2").color).toBe("red");
    expect(util.getMapHex(game, "A3").hexes).toEqual(["A1", "A3"]);
    expect(util.getMapHex(game, "Z9")).toBeUndefined();
  });
});

describe("getMapData", () => {
  const E = 150 * util.HEX_RATIO;

  it("should return nothing for a map-less game", () => {
    expect(util.getMapData({ info: {} }, "outside", 150)).toEqual({});
  });

  describe("18Test (flat-top hexes in a frame)", () => {
    const data = util.getMapData(games["18Test"], "outside", 150);

    it("should compute the size of the map", () => {
      // Columns A to J across, rows 1 to 12 down
      expect([data.maxX, data.maxY]).toEqual([10, 12]);
      expect(data.horizontal).toBe(true);
      // 10 columns, the coordinates (100) and the frame: the paper (0.15 of a
      // hex) on every side, the title (0.45) on the left and the padding
      // (0.25) on the others
      expect(data.totalWidth).toBeCloseTo(
        100 + 1.5 * 9 * E + 2 * E + (0.6 + 0.4) * 150,
      );
      expect(data.totalHeight).toBeCloseTo(100 + 75 * 13 + 2 * 0.4 * 150);
      expect(data.humanWidth).toBe("17in");
      expect(data.humanHeight).toBe("13in");
    });

    it("should place hexes on the grid", () => {
      // A1 is one edge in from the coordinates and the frame
      expect(data.hexX(1, 1)).toBeCloseTo(E + 50 + 0.6 * 150);
      expect(data.hexY(1, 1)).toBeCloseTo(75 + 50 + 0.4 * 150);
      // A column across is 1.5 edges, a row down half a hex
      expect(data.hexX(2, 2) - data.hexX(1, 1)).toBeCloseTo(1.5 * E);
      expect(data.hexY(2, 2) - data.hexY(1, 1)).toBeCloseTo(75);
    });

    it("should have the frame inside the coordinates", () => {
      expect(data.frame).toBe(true);
      expect(data.sheet).toEqual({
        x: 50,
        y: 50,
        width: data.totalWidth - 100,
        height: data.totalHeight - 100,
      });
      // The rule is 0.15 of a hex inside the paper
      expect(data.inner.x).toBeCloseTo(50 + 22.5);
      expect(data.inner.width).toBeCloseTo(data.sheet.width - 45);
      expect(data.background).toBe("water");
      expect(data.title).toBe("Testland");
    });

    it("should resolve the hexes and the hexsides", () => {
      expect(data.hexes).toHaveLength(games["18Test"].map.hexes.length);
      expect(data.hexsides).toBe(games["18Test"].map.hexsides);
      expect(data.a1Valid).toBe(true);
    });

    it("should have a smaller map at a smaller hex width", () => {
      const small = util.getMapData(games["18Test"], "outside", 75);

      expect(small.scale).toBe(0.5);
      expect(small.totalWidth - 100).toBeCloseTo((data.totalWidth - 100) / 2);
    });
  });

  it("should leave out the frame when it is turned off", () => {
    const game = (frame) => ({
      info: {},
      map: { frame, hexes: [{ hexes: ["A1", "B2"] }] },
    });
    const on = util.getMapData(game(undefined), "none", 150);
    const off = util.getMapData(game(false), "none", 150);

    expect(off.frame).toBe(false);
    expect(on.totalWidth - off.totalWidth).toBeCloseTo(150);
    expect(on.totalHeight - off.totalHeight).toBeCloseTo(120);
    expect(off.hexX(1, 1)).toBeCloseTo(E);
    expect(off.sheet).toEqual({
      x: 0,
      y: 0,
      width: off.totalWidth,
      height: off.totalHeight,
    });
  });

  it("should merge a copied variation", () => {
    const game = {
      info: {},
      map: [
        {
          frame: false,
          hexes: [{ hexes: ["A1", "A3"] }],
          hexsides: [{ hex: "A1", sides: [1] }],
        },
        {
          copy: 0,
          remove: ["A3"],
          hexes: [{ hexes: ["B2"] }],
          hexsides: [{ hex: "B2", sides: [2] }],
        },
        { copy: 0, frame: true, hexes: [] },
      ],
    };
    const data = util.getMapData(game, "none", 150, 1);

    expect(data.hexes.map((h) => h.hexes)).toEqual([["A1"], ["B2"]]);
    // The copied map comes first
    expect(data.hexsides.map((h) => h.hex)).toEqual(["A1", "B2"]);
    // The frame of the copied map, unless the map sets its own
    expect(data.frame).toBe(false);
    expect(util.getMapData(game, "none", 150, 2).frame).toBe(true);
    expect(util.getMapHexsides(game, 5)).toEqual([]);
  });
});
