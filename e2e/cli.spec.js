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

  test("reads no custom images, and refuses the flags that were for them", () => {
    const result = maker(out, "18Test");
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).not.toMatch(/Assets:/);

    for (const flags of [["--assets", "x"], ["--no-assets"]]) {
      const refused = maker(out, "18Test", ...flags);
      expect(refused.status).toBe(2);
      expect(refused.stderr).toContain(`unknown option '${flags[0]}'`);
    }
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
