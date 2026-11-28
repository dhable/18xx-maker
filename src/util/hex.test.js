import {
  APOTHEM,
  RADIUS,
  arcPath,
  fitFontSize,
  hexPoints,
  isSide,
  polar,
  riverPath,
  sideAngle,
  sideCorners,
  sidePoint,
} from "@/util/hex";

describe("hex geometry", () => {
  it("numbers the sides clockwise from the bottom", () => {
    expect(sidePoint(1)).toEqual([0, 75]);
    expect(sidePoint(4)).toEqual([0, -75]);
    // Lower left, upper left, upper right, lower right
    const [x2, y2] = sidePoint(2);
    const [x3, y3] = sidePoint(3);
    const [x5, y5] = sidePoint(5);
    const [x6, y6] = sidePoint(6);
    expect([x2 < 0, y2 > 0]).toEqual([true, true]);
    expect([x3 < 0, y3 < 0]).toEqual([true, true]);
    expect([x5 > 0, y5 < 0]).toEqual([true, true]);
    expect([x6 > 0, y6 > 0]).toEqual([true, true]);
    expect(sideAngle(1)).toBe(90);
  });

  it("finds the corners of a side, a flat-top hex", () => {
    expect(sideCorners(1)).toEqual([
      [43.301, 75],
      [-43.301, 75],
    ]);
    expect(RADIUS).toBeCloseTo(86.6025);
    expect(hexPoints().split(" ")[0]).toBe("86.603,0");
    expect(hexPoints(5).split(" ")[0]).toBe(
      `${Math.round(((APOTHEM - 5) / Math.cos(Math.PI / 6)) * 1000) / 1000},0`,
    );
  });

  it("knows a side", () => {
    expect([1, 6].every(isSide)).toBe(true);
    expect([0, 7, 1.5, "1", "center"].some(isSide)).toBe(false);
  });

  it("gives the point in a direction", () => {
    expect(polar(0, 10)).toEqual([10, 0]);
    expect(polar(90, 10)).toEqual([0, 10]);
  });
});

describe("riverPath", () => {
  it("curves from side to side, leaving each side square to it", () => {
    // Bottom to upper left: the control points are on the lines from the
    // center to the middle of each side, so neighbouring hexes join smoothly
    const d = riverPath([1, 3]);
    expect(d).toMatch(/^M 0 75 C 0 33\.75 /);
    expect(d.endsWith(` ${sidePoint(3).join(" ")}`)).toBe(true);
  });

  it("is straight across and to the center", () => {
    expect(riverPath([1, 4])).toBe("M 0 75 C 0 33.75 0 -33.75 0 -75");
    expect(riverPath([4, "center"])).toBe("M 0 -75 L 0 0");
    expect(riverPath(["center", 1])).toBe("M 0 0 L 0 75");
  });

  it("is nothing for an end that is not a side or the center", () => {
    expect(riverPath([1, 7])).toBeUndefined();
    expect(riverPath(["top", 1])).toBeUndefined();
    expect(riverPath()).toBeUndefined();
  });
});

describe("arcPath", () => {
  it("runs clockwise when the angle grows", () => {
    expect(arcPath(10, 0, 90)).toBe("M 10 0 A 10 10 0 0 1 0 10");
    expect(arcPath(10, 90, 0)).toBe("M 0 10 A 10 10 0 0 0 10 0");
    expect(arcPath(10, 0, 270)).toBe("M 10 0 A 10 10 0 1 1 0 -10");
  });
});

describe("fitFontSize", () => {
  it("keeps the size of short text and shrinks long text", () => {
    expect(fitFontSize("Ely", 9, 70)).toBe(9);
    expect(fitFontSize("x".repeat(20), 9, 55)).toBe(5);
    expect(fitFontSize("", 9, 1)).toBe(9);
    expect(fitFontSize(undefined, 9, 1)).toBe(9);
  });
});
