import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { chromium } from "playwright";

import print from "#cli/print";
import { UsageError, loadGame, startServer } from "#cli/util";

const mocks = await vi.hoisted(async () => {
  const { createFakeBrowser } = await import("./__fixtures__/browser.js");
  return { ...createFakeBrowser(), customConfig: {} };
});

vi.mock("playwright", () => ({
  chromium: { launch: vi.fn(() => mocks.browser) },
}));

vi.mock("#cli/util", async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    customConfig: mocks.customConfig,
    loadGame: vi.fn(),
    startServer: vi.fn(() => mocks.server),
  };
});

const { loadGame: realLoadGame } = await vi.importActual("#cli/util");

const cwd = process.cwd();
let tmp;
let log;

// The real 18Test game, which has every kind of data, with some changes
const game = (changes = {}) => ({ ...realLoadGame("18Test"), ...changes });

const printed = async (...args) => {
  await print(...args);
  return fs
    .readdirSync("render", { recursive: true })
    .filter((file) => file.endsWith(".pdf"))
    .map((file) => file.replaceAll("\\", "/").replace("/pdf/", "/"))
    .sort();
};

const addGame = (name) => fs.writeFileSync(`src/data/games/${name}.json`, "");

beforeEach(() => {
  vi.clearAllMocks();
  loadGame.mockImplementation(() => game());
  for (const key of Object.keys(mocks.customConfig)) {
    delete mocks.customConfig[key];
  }
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "18xx-cli-print-"));
  process.chdir(tmp);
  fs.mkdirSync("src/data/games", { recursive: true });
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
  process.chdir(cwd);
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe("print", () => {
  it("prints the map of a game to pdf, named after the title", async () => {
    addGame("18Full");

    const files = await printed("18Full", {});

    expect(files).toEqual([
      "18Full/18test-map-paginated.pdf",
      "18Full/18test-map.pdf",
    ]);
    expect(mocks.page.goto).toHaveBeenCalledWith(
      "http://localhost:1234/games/render:18Full/map?paginated=true",
      { waitUntil: "networkidle" },
    );
    expect(mocks.session.send).toHaveBeenCalledWith("Page.printToPDF", {
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
      scale: 1,
      transferMode: "ReturnAsStream",
    });
    expect(mocks.session.send).toHaveBeenCalledWith(
      "Emulation.setEmulatedMedia",
      { media: "print" },
    );
    expect(fs.readFileSync("render/18Full/pdf/18test-map.pdf", "utf-8")).toBe(
      "pdf",
    );
    expect(mocks.browser.close).toHaveBeenCalledOnce();
  });

  it("prints nothing for a game without a map", async () => {
    addGame("18Empty");
    loadGame.mockReturnValue(game({ map: undefined }));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const files = await printed("18Empty", {});

    expect(files).toEqual([]);
    expect(process.exitCode).toBe(1);
  });

  it("prints every game json file with --all", async () => {
    addGame("18A");
    addGame("18B");
    fs.writeFileSync("src/data/games/index.js", "");
    loadGame.mockReturnValue(game({ info: { title: "The Game" } }));

    const files = await printed(undefined, { all: true });

    expect(loadGame.mock.calls.map(([id]) => id).sort()).toEqual([
      "18A",
      "18B",
    ]);
    expect(files.filter((file) => file.endsWith("-map.pdf"))).toEqual([
      "18A/the-game-map.pdf",
      "18B/the-game-map.pdf",
    ]);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^Games: 18., 18.$/),
    );
  });

  it("throws a usage error when the game does not exist", async () => {
    loadGame.mockImplementationOnce(() => {
      throw new UsageError("Game 18Missing not found");
    });

    await expect(print("18Missing", {})).rejects.toThrow(
      new UsageError("Game 18Missing not found"),
    );
    expect(chromium.launch).not.toHaveBeenCalled();
    expect(startServer).not.toHaveBeenCalled();
  });

  it("waits for the browser and closes it and the server", async () => {
    addGame("18Full");
    let finished = false;
    mocks.browser.close.mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      finished = true;
    });

    await print("18Full", {});

    expect(finished).toBe(true);
    expect(mocks.server.close).toHaveBeenCalledOnce();
    expect(process.exitCode).toBeUndefined();
  });

  it("closes the browser and server when the browser cannot start", async () => {
    addGame("18Full");
    chromium.launch.mockRejectedValueOnce(new Error("no browser"));

    await expect(print("18Full", {})).rejects.toThrow("no browser");
    expect(mocks.server.close).toHaveBeenCalledOnce();
  });

  it("keeps going and exits 1 when some documents fail", async () => {
    addGame("18Full");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.session.failOnce("Page.printToPDF", new Error("timeout"));

    const files = await printed("18Full", {});

    // Both documents were tried, the first did not get written
    expect(
      mocks.session.send.mock.calls.filter(
        ([method]) => method === "Page.printToPDF",
      ),
    ).toHaveLength(2);
    expect(files).toHaveLength(1);
    expect(error).toHaveBeenCalledWith("Failed pdf/18test-map.pdf: timeout");
    expect(error).toHaveBeenCalledWith(
      expect.stringMatching(/1 documents failed:\npdf\/18test-map.pdf/),
    );
    expect(process.exitCode).toBe(1);
    expect(mocks.browser.close).toHaveBeenCalledOnce();
  });

  it("only starts the server in debug mode", async () => {
    await print("18Full", { debug: true });

    expect(startServer).toHaveBeenCalledOnce();
    expect(fs.statSync("render").isDirectory()).toBe(true);
    expect(chromium.launch).not.toHaveBeenCalled();
    expect(mocks.server.close).not.toHaveBeenCalled();
  });
});
