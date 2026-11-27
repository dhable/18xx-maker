import en from "@/locales/schema.en.json";
import { SCHEMA_KEY } from "@/util/schemaKeys";

// A function from the key of a schema description to its text. Anything that
// is not a key (a schema with plain text) is passed on.
export const useSchemaText = () => (value) =>
  typeof value === "string" && SCHEMA_KEY.test(value)
    ? (en[value] ?? value)
    : value;

// The English text of a key, for code that reads the meaning of a description
export const englishSchemaText = (value) => en[value] ?? value;
