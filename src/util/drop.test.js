import { captureFiles, isGameDrop } from "@/util/drop";

const file = (name) => ({ name });

describe("isGameDrop", () => {
  it("is a game for one json file, any case", () => {
    expect(isGameDrop([{ file: file("g.JSON") }])).toBe(true);
    expect(isGameDrop([{ file: undefined }])).toBe(true);
    expect(isGameDrop([])).toBe(true);
  });

  it("is not a game for anything else", () => {
    expect(isGameDrop([{ file: file("a.svg") }])).toBe(false);
    expect(isGameDrop([{ file: file("a.txt") }])).toBe(false);
    expect(
      isGameDrop([{ file: file("a.json") }, { file: file("b.png") }]),
    ).toBe(false);
    expect(isGameDrop([{ file: file("dir.json"), directory: true }])).toBe(
      false,
    );
  });
});

describe("captureFiles", () => {
  it("reads items before anything else, and skips what is not a file", () => {
    const a = file("a.svg");
    const found = captureFiles({
      items: [
        { kind: "string" },
        { kind: "file", getAsFile: () => a },
        {
          kind: "file",
          getAsFile: () => file("d"),
          webkitGetAsEntry: () => ({ isDirectory: true }),
        },
        {
          kind: "file",
          getAsFile: () => {
            throw new Error("gone");
          },
        },
      ],
    });

    expect(found).toEqual([
      { file: a, directory: false },
      { file: { name: "d" }, directory: true },
      { file: undefined, directory: false },
    ]);
  });

  it("falls back to the files of the transfer", () => {
    expect(captureFiles({ files: [file("x.png")] })).toEqual([
      { file: { name: "x.png" }, directory: false },
    ]);
    expect(captureFiles(undefined)).toEqual([]);
  });
});
