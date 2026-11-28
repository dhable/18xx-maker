import { describe, expect, it } from "vitest";

import gameStats from "@/util/gameStats";

describe("gameStats", () => {
  it("handles an empty game", () => {
    expect(gameStats({})).toEqual({
      places: { cities: 0, towns: 0 },
      map: { variations: 0, hexes: 0, sizes: [] },
    });
  });

  it("counts the hexes, cities and towns of the map", () => {
    const stats = gameStats({
      map: {
        hexes: [
          { hexes: ["A1", "A3"], city: { color: "red" } },
          { hexes: ["B2"], town: true },
          { hexes: ["C1"], town: false, cities: [{}] },
        ],
      },
    });
    expect(stats.places).toEqual({ cities: 2, towns: 1 });
    expect(stats.map).toEqual({
      variations: 1,
      hexes: 4,
      // Three columns across, rows up to 3 down
      sizes: [{ width: 3, height: 3 }],
    });
  });

  it("counts map variations", () => {
    const stats = gameStats({
      map: [{ hexes: [{ color: "white", hexes: ["A1"] }] }, { copy: 0 }],
    });
    expect(stats.map.variations).toBe(2);
    expect(stats.map.sizes).toHaveLength(2);
  });
});
