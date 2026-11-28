import gameSchema from "@/schemas/game.schema.json";
import {
  LAYOUTS,
  cleanOptions,
  layoutsOfConfig,
  resolveExportOptions,
} from "./options.js";
import { DOCS } from "./select.js";

describe("resolveExportOptions", () => {
  it("has no options without any layer", () => {
    expect(resolveExportOptions()).toEqual({});
  });

  it("puts the game on the defaults and the user on the game", () => {
    const game = { docs: ["map"], layouts: "all", variation: 1 };

    expect(resolveExportOptions({ game })).toEqual(game);
    expect(
      resolveExportOptions({
        defaults: { layouts: "all", variation: 0 },
        game: { docs: ["map"], variation: 1 },
        user: { layouts: "current" },
      }),
    ).toEqual({ docs: ["map"], layouts: "current", variation: 1 });
  });

  it("lets the user choose every variation over the variation of the game", () => {
    const options = resolveExportOptions({
      game: { variation: 1 },
      user: { variation: null },
    });

    expect("variation" in options).toBe(false);
  });

  it("does not let a value that is not set hide the one below", () => {
    const options = resolveExportOptions({
      game: { layouts: "all", docs: ["map"] },
      user: { layouts: undefined, docs: undefined },
    });

    expect(options).toEqual({ layouts: "all", docs: ["map"] });
  });

  it("skips what is not valid, so a game that was not checked does not fail", () => {
    const options = resolveExportOptions({
      game: {
        formats: ["gif"],
        docs: ["nothing"],
        layouts: "some",
        variation: -1,
      },
    });

    expect(options).toEqual({});
  });
});

describe("cleanOptions", () => {
  it("keeps the valid options and nothing else", () => {
    expect(
      cleanOptions({
        formats: ["pdf"],
        docs: ["map", "map"],
        extra: true,
        paginated: true,
        png: { dpi: 1 },
      }),
    ).toEqual({ docs: ["map"] });
    expect(cleanOptions(undefined)).toEqual({});
    expect(cleanOptions("pdf")).toEqual({});
  });
});

describe("layoutsOfConfig", () => {
  it("is the choice of a config, if it has one", () => {
    expect(layoutsOfConfig({ export: { allLayouts: true } })).toBe("all");
    expect(layoutsOfConfig({ export: { allLayouts: false } })).toBe("current");
    expect(layoutsOfConfig({ export: {} })).toBeUndefined();
    expect(layoutsOfConfig({})).toBeUndefined();
    expect(layoutsOfConfig()).toBeUndefined();
  });
});

describe("the schema of the exports field", () => {
  const { properties } = gameSchema.properties.exports;

  it("has the same values as the export code", () => {
    expect(properties.docs.items.enum).toEqual(DOCS);
    expect(properties.layouts.enum).toEqual(LAYOUTS);
  });

  it("has no other format than pdf", () => {
    expect(Object.keys(properties).sort()).toEqual([
      "docs",
      "layouts",
      "paginated",
      "variation",
    ]);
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
