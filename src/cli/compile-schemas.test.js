import fs from "node:fs";
import path from "node:path";

import { PUBLISHED, publishSchemaFile } from "#cli/compile-schemas";
import { SCHEMA_KEY, schemaKeys } from "../util/schemaKeys.js";

const schemas = path.join(import.meta.dirname, "../schemas");
const readSchema = (name) =>
  JSON.parse(fs.readFileSync(path.join(schemas, name), "utf-8"));

const read = (file) => fs.readFileSync(file, "utf-8");
const locales = path.join(import.meta.dirname, "../locales");
const published = path.join(import.meta.dirname, "../../public/schemas");
const strings = {
  en: JSON.parse(read(path.join(locales, "schema.en.json"))),
};

// Every description of a schema, wherever the schema keeps one
const descriptions = (node, found = []) => {
  if (Array.isArray(node)) node.forEach((part) => descriptions(part, found));
  else if (node && typeof node === "object") {
    for (const [name, value] of Object.entries(node)) {
      if (["default", "examples", "const", "enum"].includes(name)) continue;
      if (name === "description" && typeof value === "string") {
        found.push(value);
      } else {
        descriptions(value, found);
      }
    }
  }
  return found;
};

describe("the text of the source schemas", () => {
  const sources = [
    "config.schema.json",
    "game.schema.json",
    "theme.schema.json",
  ];

  it.each(sources)("%s has only keys of schema.en.json", (file) => {
    const schema = readSchema(file);
    expect(
      descriptions(schema).filter((text) => !SCHEMA_KEY.test(text)),
    ).toEqual([]);
    expect(schemaKeys(schema).filter((key) => !(key in strings.en))).toEqual(
      [],
    );
  });

  it.each(sources)("%s has a notice for every deprecated field", (file) => {
    const found = [];
    const walk = (node) => {
      if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === "object") {
        if (node.deprecated === true) found.push(node.deprecationMessage);
        Object.values(node).forEach(walk);
      }
    };
    walk(readSchema(file));
    for (const key of found) {
      expect(key).toBeDefined();
      expect(strings.en).toHaveProperty([key]);
      expect(key).toMatch(/\.deprecated$/);
    }
  });
});

describe("the published schemas", () => {
  it.each(PUBLISHED)("compiles %s to the committed file", async (file) => {
    const compiled = await publishSchemaFile(
      read(path.join(schemas, file)),
      strings.en,
    );
    expect(compiled).toBe(read(path.join(published, file)));
  });

  it.each(PUBLISHED)("%s has no key left", (file) => {
    const schema = JSON.parse(read(path.join(published, file)));
    expect(schemaKeys(schema)).toEqual([]);
  });

  it("has the notice of a deprecated field as its deprecationMessage", () => {
    const game = JSON.parse(read(path.join(published, "game.schema.json")));
    const { paginated } = game.properties.exports.properties;
    expect(paginated.deprecationMessage).toBe(
      strings.en["schema.game.exports.paginated.deprecated"],
    );
    // The description keeps the whole text
    expect(paginated.description).toBe(
      strings.en["schema.game.exports.paginated"],
    );
  });

  it("has the hex in the game schema itself", () => {
    const game = JSON.parse(read(path.join(published, "game.schema.json")));
    expect(game.$id).toBe("https://18xx-maker.com/schemas/game.schema.json");
    expect(game.definitions.map.properties.hexes.items.$ref).toBe(
      "#/definitions/hex",
    );
    expect(Object.keys(game.definitions.hex.properties)).toEqual([
      "hexes",
      "terrain",
      "color",
      "river",
      "city",
      "town",
      "name",
      "cost",
    ]);
  });
});

describe("publishSchemaFile", () => {
  it("fails on a key without text", async () => {
    const raw = '{ "description": "schema.game.nope" }';
    await expect(publishSchemaFile(raw, {})).rejects.toThrow(
      "Unknown schema key schema.game.nope",
    );
  });

  it("keeps the layout of the source", async () => {
    const raw = '{\n  "a": { "description": "schema.x" }\n}\n';
    expect(await publishSchemaFile(raw, { "schema.x": "Text" })).toBe(
      '{\n  "a": { "description": "Text" }\n}\n',
    );
  });
});
