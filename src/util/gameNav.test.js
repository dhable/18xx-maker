import { describe, expect, it } from "vitest";

import { firstSection, gameNav } from "./gameNav";

describe("gameNav", () => {
  it("has the map as its only section, on key 1", () => {
    expect(gameNav.map(({ key, section }) => [key, section])).toEqual([
      ["1", "map"],
    ]);
  });

  it("is disabled for a game without a map", () => {
    expect(gameNav[0].disabled({})).toBe(true);
    expect(gameNav[0].disabled({ map: {} })).toBe(false);
  });

  it("starts on the map, also when the game has no map", () => {
    expect(firstSection({ map: {} })).toBe("map");
    expect(firstSection({})).toBe("map");
  });
});
