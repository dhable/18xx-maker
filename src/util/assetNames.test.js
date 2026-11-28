import {
  KINDS,
  MAX_SVG_BYTES,
  assetBytes,
  assetProblem,
  assetTotals,
  assetsFolder,
  customId,
  customName,
  emptyAssets,
  extensionOf,
  findDuplicate,
  isCustomId,
  isReservedName,
  isValidName,
  kindsOfExtension,
  nameProblem,
  sameName,
  sanitizeName,
} from "@/util/assetNames";

describe("custom image names", () => {
  it.each(["star", "Star-2", "a.b_c", "1", "x".repeat(64)])(
    "accepts %s",
    (name) => {
      expect(nameProblem(name)).toBeNull();
      expect(isValidName(name)).toBe(true);
    },
  );

  it.each([
    ["", "empty"],
    [undefined, "empty"],
    ["x".repeat(65), "long"],
    ["-star", "invalid"],
    [".hidden", "invalid"],
    ["_a", "invalid"],
    ["a/b", "invalid"],
    ["a\\b", "invalid"],
    ["..", "invalid"],
    ["a b", "invalid"],
    ["name.", "invalid"],
    ["é", "invalid"],
    ["con", "reserved"],
    ["CON", "reserved"],
    ["nul.tar", "reserved"],
    ["Com1", "reserved"],
    ["lpt9", "reserved"],
  ])("refuses %j as %s", (name, problem) => {
    expect(nameProblem(name)).toBe(problem);
  });

  it("does not take names like CONSOLE or COM10 as reserved", () => {
    expect(isReservedName("console")).toBe(false);
    expect(isReservedName("com10")).toBe(false);
  });

  it("compares names without case", () => {
    expect(sameName("Foo", "foo")).toBe(true);
    expect(sameName("foo", "bar")).toBe(false);
    expect(findDuplicate(["a", "Foo"], "foo")).toBe("Foo");
    expect(findDuplicate(["a"], "b")).toBeUndefined();
  });

  it("makes a name of a file name", () => {
    expect(sanitizeName("My Star!.svg")).toBe("My-Star-");
    expect(sanitizeName("C:\\pics\\logo.SVG")).toBe("logo");
    expect(sanitizeName("--x.svg")).toBe("x");
    expect(sanitizeName("é.svg")).toBe("image");
    expect(sanitizeName("con.svg")).toBe("image");
    expect(sanitizeName(".svg")).toBe("image");
    expect(sanitizeName("")).toBe("image");
    expect(sanitizeName(`${"a".repeat(100)}.png`)).toHaveLength(64);
    for (const file of ["a b.svg", "ü.png", "x".repeat(200), "..", "nul"]) {
      expect(isValidName(sanitizeName(file))).toBe(true);
    }
  });

  it("lower-cases the extension", () => {
    expect(extensionOf("A.SVG")).toBe("svg");
    expect(extensionOf("a.tar.PNG")).toBe("png");
    expect(extensionOf("noext")).toBe("");
    expect(kindsOfExtension("svg")).toEqual(["icons", "logos"]);
    // PNG train images are no kind any more
    expect(kindsOfExtension("png")).toEqual([]);
    expect(kindsOfExtension("gif")).toEqual([]);
  });

  it("knows custom ids", () => {
    expect(customId("star")).toBe("custom/star");
    expect(isCustomId("custom/star")).toBe(true);
    expect(isCustomId("boat")).toBe(false);
    expect(isCustomId(undefined)).toBe(false);
    expect(customName("custom/star")).toBe("star");
    expect(customName("boat")).toBeUndefined();
  });

  it("puts the images of a game file next to it", () => {
    expect(assetsFolder("/games/18Test.json")).toBe("/games/18Test.assets");
    expect(assetsFolder("C:\\games\\x.JSON")).toBe("C:\\games\\x.assets");
    expect(assetsFolder("/games/noext")).toBe("/games/noext.assets");
  });
});

describe("custom image files", () => {
  it("finds why a file is not an image of a kind", () => {
    expect(assetProblem("trains", "loco", new Uint8Array(10))).toBe("kind");
    expect(assetProblem("icons", "star", new Uint8Array(10))).toBeNull();
    expect(
      assetProblem("icons", "star", new Uint8Array(MAX_SVG_BYTES + 1)),
    ).toBe("size");
    expect(assetProblem("icons", "con", new Uint8Array(1))).toBe("reserved");
    expect(assetProblem("sounds", "x", new Uint8Array(1))).toBe("kind");
  });

  it("counts the files and bytes of a map", () => {
    const assets = emptyAssets();
    assets.icons.a = "<svg/>é";
    assets.logos.b = "<svg/>";
    expect(assetTotals(assets)).toEqual({ count: 2, bytes: 8 + 6 });
    expect(assetBytes("icons", "é")).toBe(2);
    expect(assetTotals(undefined)).toEqual({ count: 0, bytes: 0 });
    expect(KINDS).toEqual(["icons", "logos"]);
  });
});
