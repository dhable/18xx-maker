import {
  docPath,
  exportJobs,
  fileName,
  formatFolder,
  safeName,
} from "#export/names";

describe("safeName", () => {
  it("keeps normal names", () => {
    expect(safeName("C&O")).toBe("C&O");
    expect(safeName("MÖJ")).toBe("MÖJ");
  });

  it("replaces path separators and reserved characters", () => {
    expect(safeName("A/B")).toBe("A_B");
    expect(safeName("..\\..\\evil")).toBe("__.._evil");
    expect(safeName('a:b*c?"d<e>f|g')).toBe("a_b_c_d_e_f_g");
  });

  it("does not start with a dot", () => {
    expect(safeName("..")).toBe("_");
    expect(safeName(".hidden")).toBe("_hidden");
  });

  it("takes numbers", () => {
    expect(safeName(5)).toBe("5");
  });
});

describe("fileName", () => {
  const game = { info: { title: "Shikoku: 1889" } };

  it("is the slugged title, the document and the extension", () => {
    expect(fileName(game, { basename: "map-paginated" }, "pdf")).toBe(
      "shikoku-1889-map-paginated.pdf",
    );
  });
});

describe("docPath", () => {
  it("is the route without a query", () => {
    expect(docPath({ route: "/games/1889/map", query: {} })).toBe(
      "/games/1889/map",
    );
  });

  it("adds the query", () => {
    expect(
      docPath({
        route: "/games/1889/map",
        query: { paginated: "true", variation: 1 },
      }),
    ).toBe("/games/1889/map?paginated=true&variation=1");
    expect(
      docPath({
        route: "/games/1889/cards",
        query: { "config.cards.layout": "die" },
      }),
    ).toBe("/games/1889/cards?config.cards.layout=die");
  });
});

describe("exportJobs", () => {
  const game = { info: { title: "Game" } };
  const docs = [{ basename: "map" }, { basename: "map-paginated" }];

  it("makes a pdf job for each document", () => {
    expect(exportJobs(game, docs)).toEqual([
      { doc: docs[0], format: "pdf", path: "game-map.pdf" },
      { doc: docs[1], format: "pdf", path: "game-map-paginated.pdf" },
    ]);
  });
});

describe("formatFolder", () => {
  it("puts a file in the pdf folder", () => {
    expect(formatFolder([{ format: "pdf", path: "a.pdf" }])).toEqual([
      { format: "pdf", path: "pdf/a.pdf" },
    ]);
  });
});
