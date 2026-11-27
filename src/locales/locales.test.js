import companies from "@/schemas/companies.schema.json";
import config from "@/schemas/config.schema.json";
import fields from "@/schemas/fields.schema.json";
import game from "@/schemas/game.schema.json";
import publishers from "@/schemas/publishers.schema.json";
import theme from "@/schemas/theme.schema.json";
import tilesDefs from "@/schemas/tiles.defs.json";
import tiles from "@/schemas/tiles.schema.json";
import tilesSrc from "@/schemas/tiles.src.json";
import { deprecatedIssues, deprecatedPaths } from "@/util/gameValidation";
import { schemaKeys } from "@/util/schemaKeys";
import en from "./en.json";
import schemaEn from "./schema.en.json";

describe("schema text", () => {
  const locale = schemaEn;

  it("has no empty text", () => {
    expect(
      Object.entries(locale)
        .filter(([, text]) => typeof text !== "string" || text.trim() === "")
        .map(([key]) => key),
    ).toEqual([]);
  });
});

describe("the keys of the schemas", () => {
  it("are all used by a schema", () => {
    const used = new Set(
      [
        companies,
        config,
        fields,
        game,
        publishers,
        theme,
        tiles,
        tilesSrc,
        tilesDefs,
      ].flatMap(schemaKeys),
    );
    expect(Object.keys(schemaEn).filter((key) => !used.has(key))).toEqual([]);
  });
});

// The note of a deprecated field in the form (DeprecatedNote) and the problem
// of the game file (deprecatedIssues) look the message up by the same key
describe("deprecation messages", () => {
  const locale = en;
  const paths = deprecatedPaths(game);

  it("finds the deprecated fields of the game schema", () => {
    expect(paths.length).toBeGreaterThan(0);
  });

  it.each(paths.map((path) => [path.join("."), path]))(
    "has a message for %s, under the key of the form and of the problem",
    (_, path) => {
      // The form has the index of a list item, the schema has "*"
      const formKey = path
        .map((part) => (part === "*" ? 0 : part))
        .filter((part) => typeof part !== "number")
        .join("_");
      const data = path.reduceRight(
        (inner, part) => (part === "*" ? [inner] : { [part]: inner }),
        1,
      );
      const problems = deprecatedIssues([path], data);
      expect(problems.map((problem) => problem.params.key)).toEqual([formKey]);
      expect(locale.problems.deprecations[formKey]).toEqual(expect.any(String));
    },
  );
});
