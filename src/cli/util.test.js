import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  UsageError,
  defaultConfig,
  loadGame,
  loadJSON,
  loadSchema,
  setup,
  startServer,
} from "#cli/util";

const cwd = process.cwd();
let tmp;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "18xx-cli-util-"));
  process.chdir(tmp);
});

afterEach(() => {
  process.chdir(cwd);
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe("setup folders", () => {
  it("creates the render folder and tolerates it existing", () => {
    setup();
    setup();
    expect(fs.statSync("render").isDirectory()).toBe(true);
  });
});

describe("loading", () => {
  it("loads json files", () => {
    fs.writeFileSync("test.json", '{"a":[1,2]}');
    expect(loadJSON("test.json")).toEqual({ a: [1, 2] });
  });

  it("throws on invalid json", () => {
    fs.writeFileSync("test.json", "{");
    expect(() => loadJSON("test.json")).toThrow(SyntaxError);
  });

  it("loads bundled games by name", () => {
    expect(loadGame("18Test").info.title).toBe("18Test");
  });

  it("throws a usage error for a game that does not exist", () => {
    expect(() => loadGame("18Missing")).toThrow(UsageError);
    expect(() => loadGame("18Missing")).toThrow("Game 18Missing not found");
  });

  it("loads schemas by filename", () => {
    expect(loadSchema("game.schema.json")).toHaveProperty("$id");
  });

  it("loads the default config", () => {
    expect(defaultConfig.paper).toEqual({
      width: 850,
      height: 1100,
      margins: 25,
    });
  });
});

describe("custom config", () => {
  afterEach(() => {
    vi.doUnmock("node:fs");
    vi.resetModules();
  });

  it("reads src/config.json when it exists", async () => {
    vi.resetModules();
    vi.doMock("node:fs", async (importOriginal) => {
      const real = await importOriginal();
      const isConfig = (file) => file.endsWith(`src${path.sep}config.json`);
      const mocked = {
        ...real.default,
        existsSync: (file) => isConfig(file) || real.default.existsSync(file),
        readFileSync: (file, ...args) =>
          isConfig(file)
            ? '{"tiles":{"layout":"die"}}'
            : real.default.readFileSync(file, ...args),
      };
      return { ...mocked, default: mocked };
    });

    const { customConfig } = await import("#cli/util");
    expect(customConfig).toEqual({ tiles: { layout: "die" } });
  });
});

describe("startServer", () => {
  let server;

  // Serve a built site in a folder under a dot folder, like a git worktree
  // under .claude, which must not 404
  const site = () => {
    const dir = path.join(tmp, ".dot", "site");
    fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), "<p>index</p>");
    fs.writeFileSync(path.join(dir, "assets", "app.js"), "export {};");
    return dir;
  };

  const start = async (dir = site()) => {
    server = startServer(0, dir);
    await new Promise((resolve) => server.once("listening", resolve));
    return server.address().port;
  };

  afterEach(async () => {
    vi.restoreAllMocks();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      server = undefined;
    }
  });

  it("serves index.html for any unknown route so the app can route it", async () => {
    const port = await start();

    const response = await fetch(
      `http://localhost:${port}/games/18Test/map?print=true`,
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("<p>index</p>");
  });

  it("serves index.html for unknown routes whose last segment has a dot", async () => {
    const port = await start();

    for (const route of ["/games/18Test/tiles/57.1", "/assets/missing.js"]) {
      const response = await fetch(`http://localhost:${port}${route}`);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe("<p>index</p>");
    }
  });

  it("serves real files with their content type", async () => {
    const port = await start();

    const response = await fetch(`http://localhost:${port}/assets/app.js`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("javascript");
    expect(await response.text()).toBe("export {};");
  });

  it("only listens on this machine", async () => {
    await start();

    expect(server.address().address).toBe("127.0.0.1");
  });

  it("is a usage error when the site is not built", () => {
    const empty = path.join(tmp, "empty");
    fs.mkdirSync(empty);

    expect(() => startServer(0, empty)).toThrow(UsageError);
    expect(() => startServer(0, empty)).toThrow("run pnpm build first");
  });
});
