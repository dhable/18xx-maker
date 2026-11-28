import { getMapData } from "@/util/map";

// [x, y] is [number, letter]: A1 [1,1], A3 [3,1], B2 [2,2], C1 [1,3]. Hexes
// are flat-top: the letters are the columns across the page, the numbers the
// rows down it.
const game = (trim, extra = {}) => ({
  info: {},
  map: {
    trim,
    frame: false,
    hexes: [{ hexes: ["A1", "A3", "B2", "C1"] }],
    ...extra,
  },
});
const W = 100;
// Half a column (the edge of a hex) and half a row (half the hex width)
const E = 100 * 0.57735;
const H = 50;
const base = () => getMapData(game(undefined), "edge", W);
const trimmed = (trim) => getMapData(game(trim), "edge", W);

describe("getMapData trim", () => {
  it("changes nothing without a trim", () => {
    const data = trimmed({});
    expect(data.totalWidth).toBe(base().totalWidth);
    expect(data.trimHalves(1, 1)).toEqual([]);
  });

  it("removes half a hex height for the top and bottom", () => {
    const [top, bottom] = [trimmed({ top: true }), trimmed({ bottom: true })];
    expect(top.totalHeight).toBeCloseTo(base().totalHeight - H);
    expect(bottom.totalHeight).toBeCloseTo(base().totalHeight - H);
    expect(top.totalWidth).toBe(base().totalWidth);
    // Only the top moves the hexes
    expect(top.hexY(1, 1)).toBeCloseTo(base().hexY(1, 1) - H);
    expect(bottom.hexY(1, 1)).toBe(base().hexY(1, 1));
  });

  it("removes half a column for the left and right", () => {
    const [left, right] = [trimmed({ left: true }), trimmed({ right: true })];
    expect(left.totalWidth).toBeCloseTo(base().totalWidth - E);
    expect(right.totalWidth).toBeCloseTo(base().totalWidth - E);
    expect(left.totalHeight).toBe(base().totalHeight);
    expect(left.hexX(1, 1)).toBeCloseTo(base().hexX(1, 1) - E);
    expect(right.hexX(1, 1)).toBe(base().hexX(1, 1));
  });

  it("trims every edge together", () => {
    const all = trimmed({ top: true, bottom: true, left: true, right: true });
    expect(all.totalHeight).toBeCloseTo(base().totalHeight - 2 * H);
    expect(all.totalWidth).toBeCloseTo(base().totalWidth - 2 * E);
  });

  it("keeps the extra total size", () => {
    const withExtra = getMapData(
      { ...game({ top: true }), info: { extraTotalHeight: 150 } },
      "edge",
      W,
    );
    const plain = getMapData(
      { ...game(), info: { extraTotalHeight: 150 } },
      "edge",
      W,
    );
    expect(withExtra.totalHeight).toBeCloseTo(plain.totalHeight - H);
  });

  it("keeps the frame around a trimmed map", () => {
    const framed = (trim) =>
      getMapData(
        { ...game(trim), map: { ...game(trim).map, frame: true } },
        "edge",
        W,
      );
    expect(framed({ top: true }).totalHeight).toBeCloseTo(
      framed({}).totalHeight - H,
    );
    expect(framed({ top: true }).hexY(1, 1)).toBeCloseTo(
      framed({}).hexY(1, 1) - H,
    );
  });

  describe("coordinates", () => {
    const BIG = ["A1", "A3", "A5", "B2", "B4", "C1", "C3", "C5"];
    const big = (trim) =>
      getMapData(
        { info: {}, map: { trim, frame: false, hexes: [{ hexes: BIG }] } },
        "edge",
        W,
      );

    it("keep the labels with the hexes, on the page", () => {
      const data = big({ top: true, bottom: true, right: true });
      const plain = big(undefined);
      // The labels at the bottom follow the hexes, which moved up by the top
      // trim, and stay on the page
      expect(data.bottomCoord(2)).toBeCloseTo(
        Math.min(plain.bottomCoord(2) - H, data.totalHeight - 10),
      );
      expect(data.rightCoord(2)).toBeCloseTo(
        Math.min(plain.rightCoord(2), data.totalWidth - 10),
      );
    });

    it("keep the top labels in the margin", () => {
      expect(big({ top: true }).topCoord(1)).toBeGreaterThanOrEqual(10);
      expect(big({ bottom: true }).topCoord(1)).toBe(big().topCoord(1));
    });

    it("keep the left labels in the margin", () => {
      expect(big({ left: true }).leftCoord(1)).toBeGreaterThanOrEqual(8);
      expect(big({ right: true }).leftCoord(1)).toBe(big().leftCoord(1));
    });
  });

  describe("trimHalves", () => {
    it("halves the outermost row and column", () => {
      const data = trimmed({
        top: true,
        bottom: true,
        left: true,
        right: true,
      });
      // A1 is the top of the first column, C1 the top of the last one and A3
      // the bottom of the first one
      expect(data.trimHalves(1, 1)).toEqual(["bottom", "right"]);
      expect(data.trimHalves(1, 3)).toEqual(["bottom", "left"]);
      expect(data.trimHalves(3, 1)).toEqual(["top", "right"]);
      // Inside the map nothing is cut
      expect(data.trimHalves(2, 2)).toEqual([]);
    });

    it("only cuts the outermost row of a staggered layout", () => {
      const data = trimmed({ top: true });
      expect(data.trimHalves(1, 3)).toEqual(["bottom"]);
      expect(data.trimHalves(2, 2)).toEqual([]);
    });
  });

  describe("a map that starts at a later row and column", () => {
    const late = (trim) =>
      getMapData(
        {
          info: {},
          map: { trim, frame: false, hexes: [{ hexes: ["B4", "C5"] }] },
        },
        "edge",
        W,
      );

    it("cuts the first row and column of the hexes", () => {
      const data = late({ top: true, left: true });
      expect(data.trimHalves(4, 2)).toEqual(["bottom", "right"]);
      expect(data.trimHalves(5, 3)).toEqual([]);
    });

    it("moves the hexes to the cut", () => {
      const plain = late({});
      const data = late({ top: true, left: true });
      expect(data.hexY(4, 2)).toBeCloseTo(data.coordOffset);
      expect(data.hexX(4, 2)).toBeCloseTo(data.coordOffset);
      expect(data.totalHeight).toBeCloseTo(plain.totalHeight - 4 * H);
      expect(data.totalWidth).toBeCloseTo(plain.totalWidth - (1.5 * E + E));
    });
  });

  describe("a map that copies another", () => {
    const copy = (trim) => ({
      info: {},
      map: [
        { trim: { top: true, left: true }, hexes: [{ hexes: ["A1", "B2"] }] },
        { copy: 0, trim },
      ],
    });
    const height = (trim) => getMapData(copy(trim), "edge", W, 1).totalHeight;

    it("keeps the trim of the copied map", () => {
      const data = getMapData(copy(undefined), "edge", W, 1);
      expect(data.trimHalves(1, 1)).toEqual(["bottom", "right"]);
    });

    it("can set an edge again or put it back", () => {
      const data = getMapData(copy({ top: false, right: true }), "edge", W, 1);
      expect(data.trimHalves(1, 1)).toEqual(["right"]);
      expect(data.trimHalves(2, 2)).toEqual(["left"]);
      expect(height({ top: false })).toBeCloseTo(height({ top: true }) + H);
    });
  });
});
