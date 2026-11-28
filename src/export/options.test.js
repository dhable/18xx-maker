import gameSchema from "@/schemas/game.schema.json";
import { cleanOptions, resolveExportOptions } from "./options.js";

describe("resolveExportOptions", () => {
  it("has no options without any layer", () => {
    expect(resolveExportOptions()).toEqual({});
  });

  it("puts the game on the defaults and the user on the game", () => {
    expect(resolveExportOptions({ game: { variation: 1 } })).toEqual({
      variation: 1,
    });
    expect(
      resolveExportOptions({
        defaults: { variation: 0 },
        game: { variation: 1 },
        user: { variation: 2 },
      }),
    ).toEqual({ variation: 2 });
    expect(
      resolveExportOptions({ defaults: { variation: 0 }, game: {} }),
    ).toEqual({ variation: 0 });
  });

  it("lets the user choose every variation over the variation of the game", () => {
    const options = resolveExportOptions({
      game: { variation: 1 },
      user: { variation: null },
    });

    expect("variation" in options).toBe(false);
  });

  it("does not let a value that is not set hide the one below", () => {
    expect(
      resolveExportOptions({
        game: { variation: 1 },
        user: { variation: undefined },
      }),
    ).toEqual({ variation: 1 });
  });

  it("skips what is not valid, so a game that was not checked does not fail", () => {
    expect(
      resolveExportOptions({
        game: { formats: ["gif"], docs: ["map"], variation: -1 },
      }),
    ).toEqual({});
    expect(resolveExportOptions({ game: { variation: 1.5 } })).toEqual({});
  });
});

describe("cleanOptions", () => {
  it("keeps the valid options and nothing else", () => {
    expect(
      cleanOptions({
        formats: ["pdf"],
        docs: ["map"],
        layouts: "all",
        paginated: true,
        variation: 0,
      }),
    ).toEqual({ variation: 0 });
    expect(cleanOptions({ variation: null })).toEqual({ variation: null });
    expect(cleanOptions(undefined)).toEqual({});
    expect(cleanOptions("pdf")).toEqual({});
  });
});

describe("the schema of the exports field", () => {
  const { properties } = gameSchema.properties.exports;

  it("has only the map variation and the deprecated paginated", () => {
    expect(Object.keys(properties).sort()).toEqual(["paginated", "variation"]);
  });

  it("describes every option", () => {
    const missing = [];
    const walk = (schema, at) => {
      if (!schema.description) missing.push(at);
      for (const [name, child] of Object.entries(schema.properties || {})) {
        walk(child, `${at}.${name}`);
      }
    };
    walk(gameSchema.properties.exports, "exports");
    expect(missing).toEqual([]);
  });
});
