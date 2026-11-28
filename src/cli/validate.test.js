import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";

import { compileSchema, draft07 } from "json-schema-library";

import { omit } from "ramda";

import validate from "#cli/validate";

import {
  bothGame,
  deprecatedGame,
  renamedGame,
} from "@tests/support/deprecatedGame.js";

const root = path.join(import.meta.dirname, "../..");
const src = (file) => path.join(root, "src", file);

let tmp;
let exit;
let write;

const writeTmp = (name, content) => {
  const file = path.join(tmp, name);
  fs.writeFileSync(file, content);
  return file;
};

// Runs the validate command and returns its exit code and output lines
const run = (...files) => {
  validate(files);
  expect(exit).toHaveBeenCalledOnce();
  const output = stripVTControlCharacters(
    write.mock.calls.map(([chunk]) => chunk).join(""),
  );
  return { code: exit.mock.calls[0][0], lines: output.split("\n") };
};

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "18xx-cli-validate-"));
  exit = vi.spyOn(process, "exit").mockImplementation(() => {});
  write = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe("validate", () => {
  it("exits 0 when every file is valid", () => {
    const { code, lines } = run(src("data/games/18Test.json"));
    expect(code).toBe(0);
    // The directory is relative to where the command runs, and Windows has
    // its own separators, so only check that it is the games folder
    expect(lines[0]).toMatch(/^valid {2}game {8}18Test\.json .*games$/);
  });

  it("skips the 18Broken test game, which has errors on purpose", () => {
    const { code, lines } = run(src("data/games/18Broken.json"));
    expect(code).toBe(0);
    expect(lines[0]).toMatch(/^skip {3}game {8}18Broken\.json/);
  });

  it("validates a game named 18Broken outside the games folder", () => {
    const file = writeTmp("18Broken.json", JSON.stringify({ info: {} }));
    expect(run(file).code).toBe(1);
  });

  it.each([
    ["schema", "schemas/game.schema.json"],
    ["game", "data/games/18Test.json"],
    ["theme", "data/themes/maps/broggles1817.json"],
    ["config", "defaults.json"],
  ])("detects %s files", (schema, file) => {
    const { code, lines } = run(src(file));
    expect(code).toBe(0);
    expect(lines[0].split(/ +/).slice(0, 3)).toEqual([
      "valid",
      schema,
      path.basename(file),
    ]);
  });

  it("expands globs", () => {
    // Globs always use forward slashes, even on Windows
    const { code, lines } = run(
      src("data/themes/maps/*.json").split(path.sep).join("/"),
    );
    const themes = fs
      .readdirSync(src("data/themes/maps"))
      .filter((file) => file.endsWith(".json"));

    expect(code).toBe(0);
    expect(lines.filter((line) => line.startsWith("valid"))).toHaveLength(
      themes.length,
    );
  });

  it("exits 1 and prints each error pointer for invalid files", () => {
    const valid = src("data/games/18Test.json");
    const invalid = writeTmp("bad.json", '{"info":{"title":5}}');

    const { code, lines } = run(valid, invalid);
    expect(code).toBe(1);
    expect(lines[0]).toMatch(/^valid /);
    expect(lines[1]).toMatch(/^invalid game {8}bad\.json /);
    expect(lines[2]).toBe(
      "#/info/title Expected 5 (number) in #/info/title to be of type string",
    );
    // Blank line after the error list
    expect(lines[3]).toBe("");
  });

  it("indents nested errors under their parent", () => {
    const invalid = writeTmp(
      "game.json",
      '{"info":{"title":"x","nameFontWeight":true}}',
    );

    const { code, lines } = run(invalid);
    expect(code).toBe(1);
    expect(lines[0]).toMatch(/^invalid game {8}game\.json /);
    expect(lines[1]).toMatch(
      /^#\/info\/nameFontWeight .*does not match any given oneof schema$/,
    );
    expect(lines[2]).toMatch(/^\.{4}#\/info\/nameFontWeight .*string$/);
    expect(lines[3]).toMatch(/^\.{4}#\/info\/nameFontWeight .*number$/);
  });

  it("collapses object values in messages", () => {
    const invalid = writeTmp(
      "game.json",
      '{"info":{"title":"x"},"map":{"hexes":[{"hexes":["A1"],"cities":{}}]}}',
    );

    const { lines } = run(invalid);
    expect(lines.join("\n")).toContain("(object)");
    expect(lines.join("\n")).not.toContain("{}");
  });

  it("reports files that are not json as errors", () => {
    const broken = writeTmp("broken.json", "{");

    const { code, lines } = run(broken);
    expect(code).toBe(1);
    expect(lines[0]).toMatch(/^error {2}unknown {5}broken\.json /);
    expect(lines.join("\n")).toContain("Expected property name");
  });

  it("validates nothing when a glob matches no files", () => {
    const { code, lines } = run(path.join(tmp, "missing.json"));
    expect(code).toBe(0);
    expect(lines).toEqual([""]);
  });

  describe("the pickers of a game", () => {
    const withGame = (game) =>
      writeTmp(
        "game.json",
        JSON.stringify({ info: { title: "Game" }, ...game }),
      );

    // x-widget is an annotation: a name the app does not have is still valid
    it("accepts an icon, a logo and a publisher the app does not have", () => {
      expect(
        run(
          withGame({
            info: { title: "Game", publisher: "nobody" },
            privates: [{ name: "P", icon: "nope" }],
            companies: [{ name: "C", abbrev: "C", logo: "nope" }],
            tokens: [{ logo: "nope", icon: "nope" }],
            phases: [
              { train: ["nope", "2"], limit: 4, tiles: "yellow" },
              { train: "nope", limit: 4, tiles: "yellow" },
            ],
          }),
        ).code,
      ).toBe(0);
    });

    it("still rejects a publisher that is not a string", () => {
      expect(
        run(withGame({ info: { title: "Game", publisher: 3 } })).code,
      ).not.toBe(0);
    });
  });

  describe("a renamed field of a game", () => {
    const withMeta = (game) => omit(["meta"], game);

    it("validates under its old name", () => {
      const file = writeTmp(
        "old.json",
        JSON.stringify(withMeta(deprecatedGame())),
      );
      expect(run(file).code).toBe(0);
    });

    it("validates under its new name", () => {
      const file = writeTmp(
        "new.json",
        JSON.stringify(withMeta(renamedGame())),
      );
      expect(run(file).code).toBe(0);
    });

    it("validates with both names", () => {
      expect(
        run(writeTmp("both.json", JSON.stringify(withMeta(bothGame())))).code,
      ).toBe(0);
    });
  });

  describe("tile border strokeWidth", () => {
    const withBorder = (border) =>
      writeTmp(
        "game.json",
        JSON.stringify({
          info: { title: "Game" },
          map: {
            hexes: [
              {
                hexes: ["A1"],
                color: "yellow",
                borders: [{ color: "blue", ...border }],
              },
            ],
          },
        }),
      );

    it("accepts a positive strokeWidth", () => {
      expect(run(withBorder({ strokeWidth: 4 })).code).toBe(0);
    });

    it("accepts a strokeWidth on a dashed border", () => {
      expect(
        run(withBorder({ dashed: true, strokeWidth: 4, width: 24 })).code,
      ).toBe(0);
    });

    it.each([["4"], [0], [-3]])("rejects strokeWidth %j", (strokeWidth) => {
      expect(run(withBorder({ strokeWidth })).code).not.toBe(0);
    });
  });

  describe("the exports of a game", () => {
    const withExports = (exports) =>
      writeTmp(
        "game.json",
        JSON.stringify({ info: { title: "Game" }, exports }),
      );

    it("accepts every option", () => {
      const { code } = run(withExports({ variation: 0 }));
      expect(code).toBe(0);
    });

    it("accepts a game without them, and with none set", () => {
      expect(run(withExports({})).code).toBe(0);
    });

    it("still accepts the deprecated paginated option", () => {
      expect(run(withExports({ paginated: true })).code).toBe(0);
    });

    it.each([
      [{ formats: ["pdf"] }, "#/exports", /formats/i],
      [{ png: { dpi: 300 } }, "#/exports", /png/i],
      [{ b18: { version: "1.0" } }, "#/exports", /b18/i],
      [{ docs: ["map"] }, "#/exports", /docs/i],
      [{ layouts: "all" }, "#/exports", /layouts/i],
      [{ variation: -1 }, "#/exports/variation", /should be 0 at minimum/],
      [{ pdf: {} }, "#/exports", /pdf/i],
      [{ paginated: "yes" }, "#/exports/paginated", /boolean/i],
    ])("rejects %j", (exports, pointer, message) => {
      const { code, lines } = run(withExports(exports));
      expect(code).toBe(1);
      const line = lines.find((l) => l.startsWith(pointer));
      expect(line).toMatch(message);
    });
  });

  describe("the config of a game", () => {
    const withConfig = (config) =>
      writeTmp(
        "game.json",
        JSON.stringify({ info: { title: "Game" }, config }),
      );

    it.each([
      { paper: { margins: 0.25 } },
      { coords: "inside", theme: "x" },
      {},
    ])("accepts %j", (config) => {
      expect(run(withConfig(config)).code).toBe(0);
    });

    it.each([
      [{ printScale: 110 }, "printScale"],
      [{ allowGameConfig: true }, "allowGameConfig"],
      [{ nothing: 1 }, "nothing"],
    ])("rejects %j", (config, key) => {
      const { code, lines } = run(withConfig(config));
      expect(code).toBe(1);
      expect(lines.some((l) => l.includes(key))).toBe(true);
    });

    const fonts = {
      families: { fancy: "Georgia, serif" },
      roles: {
        body: { family: "fancy", size: 11, weight: 400, style: "oblique" },
        title: { weight: "bold" },
      },
    };

    it("accepts fonts", () => {
      expect(run(withConfig({ fonts })).code).toBe(0);
    });

    it("has the keys of the config schema, but the two of the user", () => {
      const read = (name) =>
        JSON.parse(fs.readFileSync(src(`schemas/${name}.schema.json`), "utf8"));
      const keys = Object.keys(read("config").properties).filter(
        (key) => !["printScale", "allowGameConfig"].includes(key),
      );
      expect(read("game").properties.config.propertyNames.enum).toEqual(keys);
    });
  });

  describe("the fonts of the config", () => {
    const defaults = JSON.parse(fs.readFileSync(src("defaults.json"), "utf8"));
    const withFonts = (fonts) =>
      writeTmp("config.json", JSON.stringify({ ...defaults, fonts }));

    it("accepts roles and families", () => {
      expect(
        run(
          withFonts({
            families: { fancy: "Georgia, serif" },
            roles: { title: { family: "fancy", size: 9.5, weight: "bold" } },
          }),
        ).code,
      ).toBe(0);
    });

    it.each([
      [{ roles: { nothing: {} } }, "nothing"],
      [{ roles: { title: { style: "regular" } } }, "style"],
      [{ roles: { title: { size: "14" } } }, "size"],
      [{ roles: { title: { size: 0 } } }, "size"],
      [{ extra: 1 }, "extra"],
    ])("rejects %j", (fonts, key) => {
      const { code, lines } = run(withFonts(fonts));
      expect(code).toBe(1);
      expect(lines.some((l) => l.includes(key))).toBe(true);
    });
  });

  describe("the allow game config setting", () => {
    const defaults = JSON.parse(fs.readFileSync(src("defaults.json"), "utf8"));
    const withAllow = (allowGameConfig) =>
      writeTmp("config.json", JSON.stringify({ ...defaults, allowGameConfig }));

    it.each([true, false])("accepts %j", (value) => {
      expect(run(withAllow(value)).code).toBe(0);
    });

    it.each(["true", 1])("rejects %j", (value) => {
      const { code, lines } = run(withAllow(value));
      expect(code).toBe(1);
      expect(lines.some((l) => l.startsWith("#/allowGameConfig"))).toBe(true);
    });
  });

  describe("half hexes and a trimmed map", () => {
    const withMap = (map) =>
      writeTmp("game.json", JSON.stringify({ info: { title: "Game" }, map }));

    it.each(["top", "bottom", "left", "right"])(
      "accepts the %s half",
      (half) => {
        expect(
          run(withMap({ hexes: [{ color: "plain", half, hexes: ["A1"] }] }))
            .code,
        ).toBe(0);
      },
    );

    it("accepts a trim of any edges", () => {
      expect(
        run(withMap({ trim: { top: true, left: false }, hexes: [] })).code,
      ).toBe(0);
    });

    it("rejects an unknown half", () => {
      const { code, lines } = run(
        withMap({ hexes: [{ half: "middle", hexes: ["A1"] }] }),
      );
      expect(code).toBe(1);
      expect(lines.find((l) => l.includes("half"))).toMatch(/one of/i);
    });

    it.each([
      [true, /object/i],
      [{ middle: true }, /middle/i],
      [{ top: "yes" }, /boolean/i],
    ])("rejects the trim %j", (trim, message) => {
      const { code, lines } = run(withMap({ trim, hexes: [] }));
      expect(code).toBe(1);
      expect(lines.find((l) => l.includes("#/map/trim"))).toMatch(message);
    });
  });

  describe("the draw order of a tile element", () => {
    const withHex = (hex) =>
      writeTmp(
        "game.json",
        JSON.stringify({
          info: { title: "Game" },
          map: { hexes: [{ hexes: ["A1"], color: "yellow", ...hex }] },
        }),
      );

    it.each([
      ["a number", { values: [{ value: 20, order: 1 }] }],
      ["a negative number", { cities: [{ order: -1 }] }],
      ["zero", { labels: [{ label: "A", order: 0 }] }],
      ["true", { towns: [{ order: true }] }],
      ["a token", { tokens: [{ order: 2 }] }],
    ])("accepts %s", (_, hex) => {
      expect(run(withHex(hex)).code).toBe(0);
    });

    it.each([
      [{ values: [{ value: 20, order: false }] }],
      [{ values: [{ value: 20, order: "1" }] }],
      [{ track: [{ type: "straight", side: 1, order: 1 }] }],
      [{ divides: [{ side: 1, order: 1 }] }],
      [{ borders: [{ side: 1, order: 1 }] }],
    ])("rejects %j", (hex) => {
      expect(run(withHex(hex)).code).toBe(1);
    });
  });

  describe("the named position of a tile element", () => {
    const withHex = (hex) =>
      writeTmp(
        "game.json",
        JSON.stringify({
          info: { title: "Game" },
          map: { hexes: [{ hexes: ["A1"], color: "yellow", ...hex }] },
        }),
      );

    it.each([
      ["sharp", { centerTowns: [{ mid: "sharp" }] }],
      ["gentle with align", { towns: [{ mid: "gentle", align: "parallel" }] }],
      [
        "a side",
        { towns: [{ mid: "straight", side: 3, align: "perpendicular" }] },
      ],
      ["a value", { values: [{ value: 10, mid: "gentle", y: 5 }] }],
    ])("accepts %s", (_, hex) => {
      expect(run(withHex(hex)).code).toBe(0);
    });

    it.each([
      [{ towns: [{ mid: "wide" }] }],
      [{ towns: [{ mid: "sharp", align: "across" }] }],
      [{ towns: [{ mid: 1 }] }],
      [{ towns: [{ align: "parallel" }] }],
    ])("rejects %j", (hex) => {
      expect(run(withHex(hex)).code).toBe(1);
    });
  });

  describe("the print scale of a config", () => {
    const defaults = JSON.parse(fs.readFileSync(src("defaults.json"), "utf8"));
    const withScale = (printScale) =>
      writeTmp("config.json", JSON.stringify({ ...defaults, printScale }));

    it.each([50, 95, 100, 110.5, 200])("accepts %s", (value) => {
      expect(run(withScale(value)).code).toBe(0);
    });

    it.each([49, 201, 0, "110", true])("rejects %j", (value) => {
      const { code, lines } = run(withScale(value));
      expect(code).toBe(1);
      expect(lines.some((l) => l.startsWith("#/printScale"))).toBe(true);
    });
  });

  describe("the paper of a config", () => {
    const defaults = JSON.parse(fs.readFileSync(src("defaults.json"), "utf8"));

    // A4 in mm is not a whole number of the config's 1/100 inch units
    it("accepts a paper size that is not a whole number", () => {
      const paper = {
        width: 826.77165354,
        height: 1169.291338578,
        margins: 25,
      };
      const file = writeTmp(
        "config.json",
        JSON.stringify({ ...defaults, paper }),
      );
      expect(run(file).code).toBe(0);
    });

    it("rejects a paper size below 1", () => {
      const paper = { ...defaults.paper, height: 0.5 };
      const file = writeTmp(
        "config.json",
        JSON.stringify({ ...defaults, paper }),
      );
      expect(run(file).code).toBe(1);
    });
  });
});

// A removed field is ignored: the game is valid and the field is a warning
describe("the removed fields of a game", () => {
  const withGame = (game) =>
    writeTmp("game.json", JSON.stringify({ info: { title: "Game" }, ...game }));
  const hex = (fields) => ({ map: { hexes: [{ hexes: ["A1"], ...fields }] } });

  it("keeps a game valid and warns for each removed field", () => {
    const { code, lines } = run(
      withGame({
        pools: [{ name: "Bank" }],
        floatPercent: 50,
        trains: [{ name: "5", color: "gray", quantity: 1 }],
        ...hex({ broken: true, tokens: [{ label: "A", bgFill: "red" }] }),
      }),
    );
    expect(code).toBe(0);
    expect(lines.filter((line) => line.startsWith("valid"))).toHaveLength(1);
    expect(lines.filter((line) => line.startsWith("warning"))).toEqual([
      "warning #/pools is a removed field, it is ignored",
      "warning #/floatPercent is a removed field, it is ignored",
      "warning #/trains is a removed field, it is ignored",
      "warning #/map/hexes/0/broken is a removed field, it is ignored",
      "warning #/map/hexes/0/tokens/0/bgFill is a removed field, it is ignored",
    ]);
  });

  it("still fails for a real mistake next to a removed field", () => {
    const { code, lines } = run(
      withGame({ pools: [], map: { hexes: [], trimm: {} } }),
    );
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("trimm");
  });

  it("fails for a real error in a token next to a removed field", () => {
    const { code, lines } = run(
      withGame({
        trains: [{ name: "5" }],
        ...hex({ color: "yellow", tokens: [{ company: "A", label: "x" }] }),
      }),
    );
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("label");
  });

  it("does not list a removed field as an error too", () => {
    const { code, lines } = run(
      withGame({ pools: [], map: { hexes: [], trimm: {} } }),
    );
    expect(code).toBe(1);
    expect(lines.filter((l) => l.includes("#/pools"))).toEqual([
      "warning #/pools is a removed field, it is ignored",
    ]);
  });

  it("does not hit a field of the same name elsewhere", () => {
    expect(run(withGame({ info: { title: "x", pools: 1 } })).code).toBe(1);
  });
});

// The schemas of the source hold keys for text, the published copies the text
// of a language: a game is valid against both
describe("the published schemas", () => {
  const read = (file) => JSON.parse(fs.readFileSync(file, "utf-8"));
  const game = read(src("data/games/18Test.json"));
  const bad = { ...game, info: { ...game.info, title: 3 } };

  const check = (folder, data) => {
    const schema = compileSchema(read(path.join(folder, "game.schema.json")), {
      drafts: [draft07],
      remotes: [read(path.join(folder, "tiles.defs.json"))],
    });
    return schema.validate(data).errors;
  };

  it.each([
    ["the source", src("schemas")],
    ["en", path.join(root, "public/schemas")],
  ])("validates a game with the schema of %s", (_, folder) => {
    expect(check(folder, game)).toEqual([]);
    expect(check(folder, bad)).not.toEqual([]);
  });
});
