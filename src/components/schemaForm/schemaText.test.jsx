import { render, screen } from "@testing-library/react";

import {
  englishSchemaText,
  useSchemaText,
} from "@/components/schemaForm/schemaText";

import en from "@/locales/schema.en.json";

const layouts = "schema.game.exports.variation";

const Text = ({ value }) => <p>{useSchemaText()(value)}</p>;

describe("the text of a schema description", () => {
  it("is the English text of the key", () => {
    render(<Text value={layouts} />);
    expect(screen.getByText(en[layouts])).toBeInTheDocument();
  });

  it("passes on text that is not a key", () => {
    render(<Text value="Plain text." />);
    expect(screen.getByText("Plain text.")).toBeInTheDocument();
  });
});

describe("englishSchemaText", () => {
  it("is the English text", () => {
    expect(englishSchemaText(layouts)).toBe(en[layouts]);
    expect(englishSchemaText("Plain text.")).toBe("Plain text.");
  });
});
