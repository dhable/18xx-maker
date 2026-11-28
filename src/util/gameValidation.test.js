import { games } from "@/data";
import { bundledAssets } from "@/data/gameAssets";
import {
  REMOVED,
  assetIssues,
  closest,
  customReferences,
  deprecatedIssues,
  deprecatedPaths,
  leaves,
  readablePointer,
  removedPointers,
  shorten,
  validateGame,
} from "@/util/gameValidation";

import { brokenGame, validGame } from "@tests/support/brokenGame.js";
import {
  deprecatedGame,
  renamedGame,
  renames,
} from "@tests/support/deprecatedGame.js";

describe("gameValidation", () => {
  it.each(Object.keys(games).filter((id) => id !== "18Broken"))(
    "finds no problems in %s",
    async (id) => {
      expect(await validateGame(games[id])).toEqual([]);
    },
  );

  it("finds problems in the 18Broken test game", async () => {
    const issues = await validateGame(games["18Broken"]);
    expect(issues.length).toBeGreaterThan(3);
  });

  it("lists the removed fields of 18Broken as deprecated warnings", async () => {
    const issues = await validateGame(games["18Broken"]);
    const removed = issues.filter((issue) => issue.params.key === "removed");
    expect(removed.map((issue) => issue.pointer).sort()).toEqual([
      "companies",
      "floatPercent",
      "info.capitalization",
      "info.designerSize",
      "info.orientation",
      "info.subtitleSize",
      "map.borders",
      "map.hexes[1].cities",
      "map.hexes[1].track",
      "number_cards",
      "phases",
      "stock",
      "trains",
    ]);
    for (const issue of removed) {
      expect(issue).toMatchObject({ severity: "warning", code: "deprecated" });
    }
  });

  it.each(renames)("warns about $old", async ({ old, key }) => {
    const issues = await validateGame(deprecatedGame());
    expect(issues.find((issue) => issue.pointer === old)).toEqual({
      severity: "warning",
      code: "deprecated",
      pointer: old,
      params: { key },
    });
  });

  it.each(renames)(
    "lists $old in 18Broken as deprecated",
    async ({ old, key }) => {
      const issues = await validateGame(games["18Broken"]);
      expect(
        issues.find(
          (issue) => issue.pointer === old && issue.code === "deprecated",
        ),
      ).toMatchObject({ severity: "warning", params: { key } });
    },
  );

  it("warns only about the old names", async () => {
    const issues = await validateGame(deprecatedGame());
    expect(issues.map((issue) => issue.pointer).sort()).toEqual(
      renames.map((r) => r.old).sort(),
    );
  });

  it("does not warn when a game uses the new names", async () => {
    expect(await validateGame(renamedGame())).toEqual([]);
  });

  it("checks the values of the config of the game against the config schema", async () => {
    const game = (config) => ({ ...validGame(), config });
    expect(await validateGame(game({ margin: 10 }))).toEqual([]);

    const issues = await validateGame(
      game({ fonts: { roles: { title: { size: "big" } } } }),
    );
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      severity: "error",
      code: "type",
      pointer: "config.fonts.roles.title.size",
    });

    const unknown = await validateGame(
      game({ fonts: { roles: { title: { colour: "red" } } } }),
    );
    expect(unknown.map((issue) => issue.pointer)).toEqual([
      "config.fonts.roles.title.colour",
    ]);
  });

  it("reports an unknown setting of the config of the game once", async () => {
    const issues = await validateGame({ ...validGame(), config: { fnts: {} } });
    expect(issues.map((issue) => issue.pointer)).toEqual(["config.fnts"]);
  });

  it("ignores the meta data the app adds", async () => {
    expect(await validateGame(validGame())).toEqual([]);
  });

  it("reports every kind of mistake, errors before deprecations", async () => {
    const issues = await validateGame(brokenGame());

    expect(issues).toEqual([
      {
        severity: "error",
        code: "enum",
        pointer: "map.hexes[0].terrain",
        params: { value: '"swamp"', values: "plain, water, river, mountain" },
      },
      {
        severity: "error",
        code: "required",
        pointer: "map.hexsides[0]",
        params: { field: "sides" },
      },
      {
        severity: "error",
        code: "unknown-field-suggest",
        pointer: "map.trimm",
        params: { field: "trimm", suggestion: "trim" },
      },
      {
        severity: "error",
        code: "type",
        pointer: "exports.variation",
        params: { expected: "integer", found: "string", value: '"1"' },
      },
      {
        severity: "warning",
        code: "deprecated",
        pointer: "exports.paginated",
        params: { key: "exports_paginated" },
      },
    ]);
  });

  it("says unknown when no field is close", async () => {
    const [issue] = await validateGame({
      info: { title: "x" },
      zzzzzzzz: 1,
    });
    expect(issue).toMatchObject({
      code: "unknown-field",
      pointer: "zzzzzzzz",
      params: { field: "zzzzzzzz" },
    });
  });

  it("shows the mistake inside a oneOf, not that it is the wrong type", async () => {
    const issues = await validateGame({
      info: { title: "x" },
      map: { hexes: [{ color: "red" }], bogus: 1 },
    });
    expect(issues.map((i) => i.pointer)).toContain("map.bogus");
    expect(issues.every((i) => i.code !== "generic")).toBe(true);
  });

  it("falls back to the library message", async () => {
    const issues = await validateGame({
      info: { title: "x" },
      exports: { variation: -1 },
    });
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) expect(issue.severity).toBe("error");
  });

  describe("deprecatedPaths", () => {
    it("finds nested deprecated properties", () => {
      expect(
        deprecatedPaths({
          properties: {
            a: { deprecated: true },
            b: { properties: { c: { deprecated: true }, d: {} } },
          },
        }),
      ).toEqual([["a"], ["b", "c"]]);
    });

    const root = {
      definitions: {
        train: {
          properties: { name: {}, players: { deprecated: true } },
        },
        loop: {
          properties: {
            self: { $ref: "#/definitions/loop" },
            old: { deprecated: true },
          },
        },
      },
      properties: {
        trains: {
          type: "array",
          items: {
            allOf: [{ $ref: "#/definitions/train" }, { required: ["name"] }],
          },
        },
        companies: {
          type: "array",
          items: {
            properties: {
              trains: {
                type: "array",
                items: { $ref: "#/definitions/train" },
              },
            },
          },
        },
        loop: { $ref: "#/definitions/loop" },
        external: { $ref: "other.schema.json#/definitions/hex" },
      },
    };

    it("follows items, allOf and $ref, ends on a $ref that contains itself", () => {
      expect(deprecatedPaths(root)).toEqual([
        ["trains", "*", "players"],
        ["companies", "*", "trains", "*", "players"],
        ["loop", "old"],
      ]);
    });

    it("warns for each item that has a deprecated field", () => {
      const data = {
        trains: [{ name: "a" }, { name: "b", players: 3 }, { players: 4 }],
        companies: [{ trains: [{ players: 2 }] }, {}],
        loop: { old: 1 },
      };
      expect(
        deprecatedIssues(deprecatedPaths(root), data).map(
          ({ pointer, params, severity }) => [pointer, params.key, severity],
        ),
      ).toEqual([
        ["trains[1].players", "trains_players", "warning"],
        ["trains[2].players", "trains_players", "warning"],
        [
          "companies[0].trains[0].players",
          "companies_trains_players",
          "warning",
        ],
        ["loop.old", "loop_old", "warning"],
      ]);
      expect(deprecatedIssues(deprecatedPaths(root), { trains: "x" })).toEqual(
        [],
      );
    });

    it("has no deprecated property without a message", async () => {
      const schema = (await import("@/schemas/game.schema.json")).default;
      expect(
        deprecatedPaths(schema)
          .map((path) => path.join("."))
          .sort(),
      ).toEqual(["info.titleSize", "exports.paginated"].sort());
    });
  });

  describe("the removed fields", () => {
    // A game with the field, the pointer of the field and whether the schema
    // allows it (the config schema still has the 18xx settings)
    const top = REMOVED.find(([parent]) => parent.length === 0)[1];
    const of = (path) =>
      REMOVED.find(([parent]) => parent.join(".") === path)[1];
    const place = (fields) => ({
      map: { hexes: [{ hexes: ["A1"], ...fields }] },
    });
    const cases = [
      ...top.map((field) => [field, { [field]: 1 }, field]),
      ...of("info").map((field) => [
        `info.${field}`,
        { info: { title: "x", [field]: 1 } },
        `info.${field}`,
      ]),
      ...of("config").map((field) => [
        `config.${field}`,
        { config: { [field]: true } },
        `config.${field}`,
        true,
      ]),
      ...of("map").flatMap((field) => [
        [`map.${field}`, { map: { hexes: [], [field]: {} } }, `map.${field}`],
        [
          `map.*.${field}`,
          { map: [{ hexes: [], [field]: {} }] },
          `map[0].${field}`,
        ],
      ]),
      ...of("map.hexes.*").flatMap((field) => [
        [
          `map.hexes.*.${field}`,
          place({ [field]: 1 }),
          `map.hexes[0].${field}`,
        ],
        [
          `map.*.hexes.*.${field}`,
          { map: [{ hexes: [{ hexes: ["A1"], [field]: 1 }] }] },
          `map[0].hexes[0].${field}`,
        ],
      ]),
      // The terrain list of an 18xx hex (a name is the Age of Steam terrain)
      [
        "map.hexes.*.terrain",
        place({ terrain: [{ type: "river", cost: 40 }] }),
        "map.hexes[0].terrain",
      ],
      [
        "map.*.hexes.*.terrain",
        { map: [{ hexes: [{ hexes: ["A1"], terrain: { type: "water" } }] }] },
        "map[0].hexes[0].terrain",
      ],
    ];

    it("has a case for every removed field", () => {
      const covered = new Set(cases.map(([name]) => name));
      for (const [parent, fields] of REMOVED) {
        for (const field of fields) {
          expect(covered.has([...parent, field].join("."))).toBe(true);
        }
      }
    });

    it.each(cases)(
      "warns for %s, once and without a suggestion",
      async (_, game, pointer) => {
        const issues = await validateGame({ info: { title: "x" }, ...game });
        expect(
          issues.filter((issue) =>
            issue.pointer.endsWith(pointer.split(".").pop()),
          ),
        ).toEqual([
          {
            severity: "warning",
            code: "deprecated",
            pointer,
            params: { key: "removed" },
          },
        ]);
      },
    );

    it.each(cases.filter(([, , , open]) => !open))(
      "is not allowed by the schema any more: %s",
      async (_, game, pointer) => {
        // A field the schema still allowed would be reported by nobody
        const [{ compileSchema, draft07 }, game_] = await Promise.all([
          import("json-schema-library"),
          import("@/schemas/game.schema.json"),
        ]);
        const compiled = compileSchema(game_.default, { drafts: [draft07] });
        const errors = compiled
          .validate({ info: { title: "x" }, ...game })
          .errors.flatMap((e) => leaves(e));
        expect(
          errors.some((e) => readablePointer(e.data.pointer) === pointer),
        ).toBe(true);
      },
    );

    it("finds the removed fields of the data by their path", () => {
      expect(
        removedPointers({
          trains: [{ discount: 1 }, {}],
          map: {
            hexes: [{ hexes: ["A1"], track: [], city: { color: "red" } }],
            roundTracker: {},
          },
          pools: [],
          "a/b": 1,
        }),
      ).toEqual([
        "#/pools",
        "#/trains",
        "#/map/roundTracker",
        "#/map/hexes/0/track",
      ]);
      expect(removedPointers({ map: "x", info: 1 })).toEqual([]);
    });

    it("reports an 18xx hex once per removed field, without noise", async () => {
      const game = place({
        color: "yellow",
        track: [{ side: 1 }],
        cities: [{ name: { name: "Old" } }],
      });
      const issues = await validateGame({ info: { title: "x" }, ...game });
      expect(issues).toEqual([
        {
          severity: "warning",
          code: "deprecated",
          pointer: "map.hexes[0].cities",
          params: { key: "removed" },
        },
        {
          severity: "warning",
          code: "deprecated",
          pointer: "map.hexes[0].track",
          params: { key: "removed" },
        },
      ]);
    });

    it("ignores the values of a removed setting of the config", async () => {
      const issues = await validateGame({
        info: { title: "x" },
        config: { currency: { border: "yes" }, margin: "wide" },
      });
      expect(issues.map(({ code, pointer }) => [code, pointer])).toEqual([
        ["type", "config.margin"],
        ["deprecated", "config.currency"],
      ]);
    });

    it("still reports an unknown field of a hex", async () => {
      const issues = await validateGame({
        info: { title: "x" },
        ...place({ bogus: 1 }),
      });
      expect(issues).toEqual([
        {
          severity: "error",
          code: "unknown-field",
          pointer: "map.hexes[0].bogus",
          params: { field: "bogus" },
        },
      ]);
    });

    it("takes the terrain name of a hex, and reports any other one", async () => {
      expect(removedPointers(place({ terrain: "water" }))).toEqual([]);
      const issues = await validateGame({
        info: { title: "x" },
        ...place({ terrain: "swamp" }),
      });
      expect(issues).toMatchObject([
        { severity: "error", code: "enum", pointer: "map.hexes[0].terrain" },
      ]);
    });

    it("keeps the errors before the removed fields", async () => {
      const issues = await validateGame({
        info: { title: "x" },
        pools: [],
        map: { hexes: [], trimm: {} },
      });
      expect(issues.map((issue) => issue.code)).toEqual([
        "unknown-field-suggest",
        "deprecated",
      ]);
    });
  });

  describe("readablePointer", () => {
    it.each([
      ["#/map/hexes/3/color", "map.hexes[3].color"],
      ["#/a~1b/c~0d", "a/b.c~d"],
      ["#", ""],
      [undefined, ""],
      ["#/0", "[0]"],
    ])("reads %s", (pointer, expected) => {
      expect(readablePointer(pointer)).toBe(expected);
    });
  });

  describe("shorten", () => {
    it("quotes strings and cuts long values", () => {
      expect(shorten("a")).toBe('"a"');
      expect(shorten(1)).toBe("1");
      expect(shorten(undefined)).toBe("");
      expect(shorten("x".repeat(100))).toHaveLength(40);
    });
  });

  describe("closest", () => {
    it("ignores case and punctuation", () => {
      expect(closest("cell_height", ["cellHeight", "type"])).toBe("cellHeight");
    });
    it("allows a small typo", () => {
      expect(closest("tokenz", ["tokens", "tiles"])).toBe("tokens");
    });
    it("gives none for a far or tied match", () => {
      expect(closest("zzzz", ["tokens"])).toBeUndefined();
      expect(closest("ab", ["ac", "ad"])).toBeUndefined();
      expect(closest("x", [])).toBeUndefined();
      expect(closest("x", undefined)).toBeUndefined();
    });
  });

  describe("custom images", () => {
    const game = {
      // The removed parts of a game are not drawn, their images do not count
      tokens: [{ icon: "custom/star" }],
      companies: [{ name: "A", logo: "custom/gone" }],
      trains: [{ name: "2", image: "custom/loco" }],
      map: {
        hexes: {
          plain: {
            icons: [{ type: "custom/star" }, { type: "boat" }],
            terrain: [{ type: "custom/mud" }],
            tokens: [{ logo: "custom/crest" }, { icon: "custom/gone" }],
            hexes: ["A1"],
          },
          city: { color: "plain", icons: { 1: "custom/star" }, hexes: ["A2"] },
          single: { terrain: { type: "custom/pit" }, hexes: ["A3"] },
        },
      },
      // Not an image reference
      info: { description: "custom/star", image: "custom/nothing" },
    };

    it("finds the references with their kind and pointer", () => {
      expect(
        customReferences(game).map(({ kind, id, pointer }) => [
          kind,
          id,
          pointer,
        ]),
      ).toEqual([
        ["icons", "custom/star", "#/map/hexes/plain/icons/0/type"],
        ["icons", "custom/mud", "#/map/hexes/plain/terrain/0/type"],
        ["logos", "custom/crest", "#/map/hexes/plain/tokens/0/logo"],
        ["icons", "custom/gone", "#/map/hexes/plain/tokens/1/icon"],
        ["icons", "custom/star", "#/map/hexes/city/icons/1"],
        ["icons", "custom/pit", "#/map/hexes/single/terrain/type"],
      ]);
    });

    it("warns about the ones the game does not have", () => {
      const assets = {
        icons: { star: "x", mud: "x" },
        logos: { crest: "x" },
      };
      expect(
        assetIssues(game, assets).map(({ code, severity, pointer, params }) => [
          code,
          severity,
          pointer,
          params.id,
        ]),
      ).toEqual([
        [
          "missing-asset",
          "warning",
          "map.hexes.plain.tokens[1].icon",
          "custom/gone",
        ],
        [
          "missing-asset",
          "warning",
          "map.hexes.single.terrain.type",
          "custom/pit",
        ],
      ]);
    });

    it("finds an image by its own name only", () => {
      const assets = { icons: Object.create(null), logos: {} };
      const data = {
        map: {
          hexes: {
            a: {
              tokens: [
                { icon: "custom/__proto__" },
                { icon: "custom/toString" },
              ],
            },
          },
        },
      };
      expect(assetIssues(data, assets)).toHaveLength(2);
    });

    it("does not look at the images of the removed 18xx fields of a hex", () => {
      const data = {
        map: {
          hexes: [{ hexes: ["A1"], icons: [{ type: "custom/star" }] }],
        },
      };
      expect(customReferences(data)).toEqual([]);
    });

    it("finds no problem in 18Test, with its images or without", async () => {
      expect(
        await validateGame(games["18Test"], bundledAssets["18Test"]),
      ).toEqual([]);
      expect(await validateGame(games["18Test"], {})).toEqual([]);
      expect(await validateGame(games["18Test"])).toEqual([]);
    });
  });
});
