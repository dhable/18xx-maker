import { spawnSync } from "node:child_process";
import path from "node:path";

import { loadGameConfig } from "#cli/export";
import { loadGame } from "#cli/util";
import { documents } from "#export/documents";
import { exportJobs } from "#export/names";
import { selectDocs } from "#export/select";

const data = { slug: "18Test" };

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

  it("is the map, and the map on pages when it does not fit on one", () => {
    expect(docs.map((doc) => doc.basename)).toEqual(["map", "map-paginated"]);
  });

  it("has the route and query of the page", () => {
    expect(byId(docs, "map")).toMatchObject({
      kind: "map",
      route: "/games/18Test/map",
      query: {},
      mode: "single",
    });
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
      slug: "render:18Test",
    });
    expect(
      other.every((doc) => doc.route.startsWith("/games/render:18Test/")),
    ).toBe(true);
  });

  it("has the paper of the config", () => {
    expect(byId(docs, "map").paper).toEqual(
      loadGameConfig(loadGame("18Test")).paper,
    );
  });

  it("is nothing for a game without a map", () => {
    expect(list({ map: undefined })).toEqual([]);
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

  it("has no paginated document for a map that fits on one page", () => {
    expect(paginated(loadGameConfig(game).paper)).toEqual(["map/paginated"]);
    expect(paginated({ width: 5000, height: 5000, margins: 25 })).toEqual([]);
  });
});

describe("map variations", () => {
  const map = loadGame("18Test").map;
  const docs = list({ map: [map, map] });

  it("has the map, and the paginated map, of each variation", () => {
    expect(ids(docs)).toEqual([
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

  it("selects one variation, or every one", () => {
    expect(ids(selectDocs(docs, { variation: 1 }))).toEqual([
      "map-1",
      "map-1/paginated",
    ]);
    expect(ids(selectDocs(docs, {}))).toEqual(ids(docs));
    // A game with one map has no variations to leave out
    expect(ids(selectDocs(list(), { variation: 1 }))).toEqual(ids(list()));
  });
});

describe("sharing with the browser", () => {
  it("has the paths of exportJobs", () => {
    const jobs = exportJobs(loadGame("18Test"), list());
    expect(jobs).toEqual([
      expect.objectContaining({ format: "pdf", path: "18test-map.pdf" }),
      expect.objectContaining({
        format: "pdf",
        path: "18test-map-paginated.pdf",
      }),
    ]);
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
