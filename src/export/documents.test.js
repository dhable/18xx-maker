import { spawnSync } from "node:child_process";
import path from "node:path";

import { loadExportData, loadGameConfig } from "#cli/export";
import { loadGame } from "#cli/util";
import { documents } from "#export/documents";
import { exportJobs } from "#export/names";

const data = { ...loadExportData(), slug: "18Test" };

const list = (changes = {}, configChanges) => {
  const game = { ...loadGame("18Test"), ...changes };
  const config = configChanges
    ? { ...loadGameConfig(game), ...configChanges }
    : loadGameConfig(game);
  return documents(game, config, data);
};

const ids = (docs) => docs.map((doc) => doc.id);
const byId = (docs, id) => docs.find((doc) => doc.id === id);

describe("documents", () => {
  const docs = list();

  it("lists the pdf documents in print order", () => {
    expect(docs.map((doc) => doc.basename)).toEqual([
      "background",
      "cards-miniEuroDie",
      "charters",
      "map",
      "map-paginated",
      "market",
      "market-paginated",
      "par",
      "revenue",
      "revenue-paginated",
      "tile-manifest",
      "tiles-die",
      "tokens",
    ]);
  });

  it("gives every document a unique id", () => {
    expect(new Set(ids(docs)).size).toBe(docs.length);
  });

  it("has the route and query of the page", () => {
    expect(byId(docs, "map/paginated")).toMatchObject({
      kind: "map",
      route: "/games/18Test/map",
      query: { paginated: "true" },
      mode: "paginated",
    });
  });

  it("uses the slug in the routes", () => {
    const game = loadGame("18Test");
    const other = documents(game, loadGameConfig(game), {
      ...data,
      slug: "render:18Test",
    });
    expect(
      other.every((doc) => doc.route.startsWith("/games/render:18Test/")),
    ).toBe(true);
  });
});

describe("data checks", () => {
  const kinds = (docs) => [...new Set(docs.map((doc) => doc.kind))];
  const none = {
    companies: undefined,
    map: undefined,
    players: undefined,
    privates: undefined,
    stock: undefined,
    tiles: undefined,
    tokens: undefined,
    trains: undefined,
  };

  it("only has the background and revenue without data", () => {
    expect(kinds(list(none))).toEqual(["background", "revenue"]);
  });

  it("has cards for any of companies, privates, trains or players", () => {
    for (const key of ["companies", "privates", "trains", "players"]) {
      const game = { ...none, [key]: loadGame("18Test")[key] };
      expect(kinds(list(game))).toContain("cards");
    }
    expect(kinds(list(none))).not.toContain("cards");
  });

  it("has tokens for companies or extra tokens", () => {
    expect(kinds(list({ ...none, tokens: ["Round"] }))).toContain("tokens");
    expect(kinds(list({ ...none, companies: [] }))).toContain("tokens");
    expect(kinds(list(none))).not.toContain("tokens");
  });

  it("has charters for companies only", () => {
    expect(kinds(list({ ...none, tokens: ["Round"] }))).not.toContain(
      "charters",
    );
  });

  it("has the market and par when the stock has them", () => {
    const stock = loadGame("18Test").stock;
    expect(
      kinds(list({ ...none, stock: { ...stock, market: undefined } })),
    ).not.toContain("market");
    expect(
      kinds(list({ ...none, stock: { ...stock, par: undefined } })),
    ).not.toContain("par");
    expect(kinds(list({ ...none, stock }))).toEqual(
      expect.arrayContaining(["market", "par"]),
    );
  });
});

describe("layouts", () => {
  it("has a document for each layout of the config", () => {
    const docs = list({}, { export: { allLayouts: true } });

    const cards = docs.filter((doc) => doc.kind === "cards");
    expect(cards.map((doc) => doc.basename)).toEqual(
      data.layouts.cards.map((layout) => `cards-${layout}`),
    );
    expect(cards[0].query).toEqual({
      "config.cards.layout": data.layouts.cards[0],
    });
    expect(
      docs.filter((doc) => doc.kind === "tokens").map((doc) => doc.basename),
    ).toEqual(data.layouts.tokens.map((layout) => `tokens-${layout}`));
    expect(docs.filter((doc) => doc.kind === "tiles")).toHaveLength(
      data.layouts.tiles.length,
    );
  });
});

describe("paginated documents", () => {
  const game = loadGame("18Test");
  const paginated = (paper) =>
    ids(
      documents(game, { ...loadGameConfig(game), paper }, data).filter(
        (doc) => doc.mode === "paginated",
      ),
    );

  it("has no paginated document for what fits on one page", () => {
    // The par of 18Test fits on a letter page, the others do not
    expect(paginated(loadGameConfig(game).paper)).toEqual([
      "map/paginated",
      "market/paginated",
      "revenue/paginated",
    ]);
    expect(paginated({ width: 5000, height: 5000, margins: 25 })).toEqual([]);
  });

  it("has a paginated document for what does not fit on one page", () => {
    expect(paginated({ width: 300, height: 300, margins: 25 })).toEqual([
      "map/paginated",
      "market/paginated",
      "par/paginated",
      "revenue/paginated",
    ]);
  });
});

describe("map variations", () => {
  it("has the map, and the paginated map, of each variation", () => {
    const map = loadGame("18Test").map;
    const docs = list({ map: [map, map] });

    expect(ids(docs).filter((id) => id.startsWith("map"))).toEqual([
      "map-0",
      "map-0/paginated",
      "map-1",
      "map-1/paginated",
    ]);
    expect(byId(docs, "map-1")).toMatchObject({
      query: { variation: 1 },
      variation: 1,
      basename: "map-1",
    });
    expect(byId(docs, "map-1/paginated")).toMatchObject({
      query: { paginated: "true", variation: 1 },
      basename: "map-1-paginated",
    });
  });
});

describe("sharing with the browser", () => {
  it("has the paths of exportJobs", () => {
    const jobs = exportJobs(loadGame("18Test"), list());
    expect(jobs).toHaveLength(list().length);
    expect(jobs[0]).toMatchObject({
      format: "pdf",
      path: "18test-background.pdf",
    });
  });

  it("names the sheets without their layout when asked to", () => {
    const game = loadGame("18Test");
    const config = loadGameConfig(game);
    const plain = (config) =>
      documents(game, config, { ...data, plainSheetNames: true })
        .filter((doc) => doc.mode === "single" && doc.id.includes(":"))
        .map((doc) => doc.basename);

    expect(plain(config)).toEqual(["cards", "tiles", "tokens"]);
    expect(plain({ ...config, export: { allLayouts: true } })).toContain(
      "cards-free",
    );
  });

  it("runs in Node without the Vite alias", () => {
    const root = path.join(import.meta.dirname, "../..");
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `await import("#export/documents"); await import("#export/run"); await import("#util/resolveConfig");`,
      ],
      { cwd: root, encoding: "utf-8" },
    );
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });
});
