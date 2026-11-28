import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { format } from "prettier";

import { loadJSON } from "#cli/util";
import { resolveSchemaKeys } from "../util/schemaKeys.js";

export const PUBLISHED = [
  "config.schema.json",
  "game.schema.json",
  "theme.schema.json",
];

const srcDir = path.join(import.meta.dirname, "../schemas");
const localesDir = path.join(import.meta.dirname, "../locales");
const publicDir = path.join(import.meta.dirname, "../../public/schemas");

// The text of a schema file, its keys replaced by their English text. Throws
// on a key without text. The file keeps the layout of its source, the keys
// are replaced in the text.
export const publishSchemaFile = async (raw, strings) => {
  const resolved = resolveSchemaKeys(JSON.parse(raw), strings);
  const text = raw.replace(
    /("(?:description|deprecationMessage)": )"(schema\.[\w.-]+)"/g,
    (_, name, key) => `${name}${JSON.stringify(strings[key])}`,
  );
  // A key the replacement missed would leak into the published file
  if (!isDeepStrictEqual(JSON.parse(text), resolved)) {
    throw new Error("A schema key was not replaced");
  }
  return format(text, { filepath: "schema.json" });
};

// Every published schema, with its text, in public/schemas
export const publish = async () => {
  const strings = loadJSON(path.join(localesDir, "schema.en.json"));
  fs.mkdirSync(publicDir, { recursive: true });
  for (const file of PUBLISHED) {
    const raw = fs.readFileSync(path.join(srcDir, file), "utf-8");
    fs.writeFileSync(
      path.join(publicDir, file),
      await publishSchemaFile(raw, strings),
    );
  }
};
