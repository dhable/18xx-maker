import { getMapData, toCoords } from "@/util/map";

// Coordinates are [number, letter]: A1 [1,1], A3 [3,1], B2 [2,2], C1 [1,3].
// Hexes are flat-top: letters run across the page, numbers down it.
const game = (hexes, map = {}) => ({
  info: {},
  map: { frame: false, hexes: [{ hexes }], ...map },
});
const hexes = ["A1", "A3", "B2", "C1"];
// The edge of a 100 wide hex, and a column (1.5 edges)
const edge = 100 * 0.57735;
const column = 1.5 * edge;

describe("toCoords", () => {
  it("returns null for strings that aren't coordinates", () => {
    expect(toCoords("??")).toBeNull();
  });
});

describe("getMapData edge coordinate positions", () => {
  const data = getMapData(game(hexes), "edge", 100, 0);

  it("puts top coordinates above the top hex of each column", () => {
    expect(data.topCoord(1)).toBe(10);
    // Column B starts half a hex lower
    expect(data.topCoord(2)).toBe(60);
  });

  it("puts left coordinates beside the first hex of each row", () => {
    expect(data.leftCoord(1)).toBeCloseTo(8);
    // Row 2 starts a column further in, less the half column its neighbours
    // stick out
    expect(data.leftCoord(2)).toBeCloseTo(10 + column - edge);
  });

  it("puts bottom and right coordinates past the last hexes", () => {
    expect(data.bottomCoord(1)).toBe(240);
    expect(data.bottomCoord(3)).toBe(140);
    expect(data.rightCoord(1)).toBeCloseTo(-46 + column * 4);
  });

  it("moves the coordinates with the frame", () => {
    const framed = getMapData(game(hexes, { frame: true }), "edge", 100, 0);
    // The frame puts the hexes 40 lower (the paper and the padding) and 60
    // further right (the paper and the band of the title)
    expect(framed.topCoord(1)).toBeCloseTo(data.topCoord(1) + 40);
    expect(framed.leftCoord(1)).toBeCloseTo(data.leftCoord(1) + 60);
    expect(framed.hexY(1, 1) - data.hexY(1, 1)).toBeCloseTo(40);
    expect(framed.hexX(1, 1) - data.hexX(1, 1)).toBeCloseTo(60);
  });
});

describe("getMapData a1Valid", () => {
  it.each([
    ["A1", true],
    ["B2", true],
    ["A2", false],
    ["B1", false],
  ])("is %s for a map starting at %s", (hex, valid) => {
    expect(getMapData(game([hex]), "edge", 100, 0).a1Valid).toBe(valid);
  });
});
