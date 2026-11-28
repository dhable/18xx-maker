import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { expect, test } from "@playwright/test";

import { pageSize, pages } from "./export-files.js";

// maker export against the built site (dist/site), for 18Test, in a browser of
// its own. The page counts are the golden values of 18Test.
const bin = path.resolve(import.meta.dirname, "../bin/maker.js");
const fixture = path.resolve(import.meta.dirname, "fixtures/e2e-game.json");

const maker = (out, ...args) =>
  spawnSync(
    process.execPath,
    [bin, "export", ...args, "--jobs", "2", "--out", out],
    {
      cwd: out,
      encoding: "utf-8",
    },
  );

let out;

test.beforeEach(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), "18xx-e2e-cli-"));
});

test.afterEach(() => {
  fs.rmSync(out, { recursive: true, force: true });
});

test.describe("maker export 18Test", () => {
  test.setTimeout(120_000);

  test("writes the pdfs in the pdf folder of the game", () => {
    const result = maker(out, "18Test");
    expect(result.status, result.stderr).toBe(0);

    const dir = path.join(out, "18Test");
    expect(fs.readdirSync(dir)).toEqual(["pdf"]);
    expect(fs.readdirSync(path.join(dir, "pdf")).sort()).toEqual([
      "18test-map-paginated.pdf",
      "18test-map.pdf",
    ]);
    expect(pages(path.join(dir, "pdf/18test-map.pdf"))).toBe(1);
    expect(pages(path.join(dir, "pdf/18test-map-paginated.pdf"))).toBe(4);
    // The paginated map is on the paper of the config, US Letter, turned
    // sideways for the wide map
    expect(pageSize(path.join(dir, "pdf/18test-map-paginated.pdf"))).toEqual([
      792, 612,
    ]);
  });

  test("loads the custom images of the assets folder, unless --no-assets", () => {
    const args = ["18Test"];

    const withAssets = maker(out, ...args);
    expect(withAssets.status, withAssets.stderr).toBe(0);
    expect(withAssets.stdout).toMatch(/Assets: 2 custom images for 18Test/);

    fs.rmSync(path.join(out, "18Test"), { recursive: true });
    const without = maker(out, ...args, "--no-assets");
    expect(without.status, without.stderr).toBe(0);
    expect(without.stdout).not.toMatch(/Assets:/);
  });

  test("takes the assets folder of a game file and of --assets", () => {
    const game = path.join(out, "mine.json");
    const games = path.resolve(import.meta.dirname, "../src/data/games");
    fs.copyFileSync(path.join(games, "18Test.json"), game);
    const bundled = path.join(games, "18Test.assets");
    const run = (...extra) => maker(out, game, ...extra);

    // Nothing next to the file: the images the game uses are missing
    const none = run();
    expect(none.status, none.stderr).toBe(0);
    expect(none.stdout).not.toMatch(/Assets:/);

    const named = run("--assets", bundled);
    expect(named.status, named.stderr).toBe(0);
    expect(named.stdout).toMatch(/Assets: 2 custom images for mine from/);

    fs.cpSync(bundled, path.join(out, "mine.assets"), { recursive: true });
    fs.writeFileSync(path.join(out, "mine.assets/icons/bad name.svg"), "x");
    const beside = run();
    expect(beside.status, beside.stderr).toBe(0);
    expect(beside.stdout).toMatch(/Assets: 2 custom images for mine/);
    expect(beside.stderr).toMatch(/bad name\.svg: the name is not usable/);

    const missing = run("--assets", path.join(out, "nope"));
    expect(missing.status).not.toBe(0);
    expect(missing.stderr).toMatch(/nope not found/);
  });

  test("refuses the flags of the formats that are gone", () => {
    for (const flag of ["--format", "--dpi", "--background", "--docs"]) {
      const result = maker(out, "18Test", flag, "x");
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(`unknown option '${flag}'`);
    }
  });

  test("exports a game file", () => {
    const result = maker(out, fixture);
    expect(result.status, result.stderr).toBe(0);

    expect(fs.readdirSync(path.join(out, "e2e-game/pdf")).sort()).toEqual([
      "e2e-fixture-game-map-paginated.pdf",
      "e2e-fixture-game-map.pdf",
    ]);
  });

  test("has the exports of a game file, and a flag over them", () => {
    const file = path.join(out, "boxed.json");
    const game = JSON.parse(fs.readFileSync(fixture, "utf-8"));
    fs.writeFileSync(
      file,
      JSON.stringify({
        ...game,
        map: [game.map, game.map],
        exports: { variation: 1 },
      }),
    );

    let result = maker(out, file);
    expect(result.status, result.stderr).toBe(0);
    expect(fs.readdirSync(path.join(out, "boxed/pdf")).sort()).toEqual([
      "e2e-fixture-game-map-1-paginated.pdf",
      "e2e-fixture-game-map-1.pdf",
    ]);

    fs.rmSync(path.join(out, "boxed"), { recursive: true });
    result = maker(out, file, "--variation", "0");
    expect(result.status, result.stderr).toBe(0);
    expect(fs.readdirSync(path.join(out, "boxed/pdf")).sort()).toEqual([
      "e2e-fixture-game-map-0-paginated.pdf",
      "e2e-fixture-game-map-0.pdf",
    ]);
  });
});
