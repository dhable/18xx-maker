import { describe, expect, it } from "vitest";

import gameStats from "@/util/gameStats";

describe("gameStats", () => {
  it("handles an empty game", () => {
    expect(gameStats({})).toEqual({
      gauges: [],
      map: { variations: 0, hexes: 0, sizes: [] },
    });
  });

  it("counts the gauges of the map", () => {
    const stats = gameStats({
      map: {
        hexes: [
          {
            color: "yellow",
            hexes: ["A1", "A3"],
            track: [{ type: "straight", side: 1, gauge: "narrow" }],
          },
          {
            color: "yellow",
            hexes: ["B2"],
            track: [{ type: "straight", side: 1 }],
          },
        ],
      },
    });
    expect(stats.gauges).toEqual([
      { gauge: "narrow", count: 2 },
      { gauge: "normal", count: 1 },
    ]);
    expect(stats.map).toEqual({
      variations: 1,
      hexes: 3,
      sizes: [{ width: 3, height: 2 }],
    });
  });

  it("hides gauges when all track is normal", () => {
    expect(
      gameStats({
        map: {
          hexes: [{ hexes: ["A1"], track: [{ type: "straight", side: 1 }] }],
        },
      }).gauges,
    ).toEqual([]);
  });

  it("counts map variations", () => {
    const stats = gameStats({
      map: [{ hexes: [{ color: "white", hexes: ["A1"] }] }, { copy: 0 }],
    });
    expect(stats.map.variations).toBe(2);
    expect(stats.map.sizes).toHaveLength(2);
  });
});
