import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { _electron as electron, expect, test } from "@playwright/test";

import { expected, pages } from "./export-files.js";

// The two real export paths, CLI and app, each exporting the same small fixed
// set of 18Test (see export-files.js) and checking the real
// files on disk. No mocks: the CLI is bin/maker.js on dist/site, the app is
// dist/main (pnpm build && pnpm build:app first). They run on Linux, macOS and
// Windows in the "Export" job of CI, and must assert the same on every OS.
const root = path.resolve(import.meta.dirname, "..");
const bin = path.join(root, "bin/maker.js");
const main = path.join(root, "dist/main/index.cjs");

test.describe.configure({ mode: "serial" });
test.setTimeout(180_000);

let out;
let app;

test.beforeEach(() => {
  // The real path: the temp dir of macOS is a symlink and the one of Windows
  // can be a short 8.3 name, and the app shows the folder it was given
  out = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "18xx-e2e-export-")),
  );
});

test.afterEach(async () => {
  await app?.close().catch(() => {});
  app = undefined;
  fs.rmSync(out, { recursive: true, force: true });
});

// Every path leaves the same files in a folder, so the check is shared
const check = (dir) => {
  expect(fs.readdirSync(dir).every((name) => name.endsWith(".pdf"))).toBe(true);
  expect(pages(path.join(dir, expected.pdf.file))).toBe(expected.pdf.pages);
};

test("export › cli › pdf", () => {
  const result = spawnSync(
    process.execPath,
    [bin, "export", "18Test", "--docs", "map", "--jobs", "2", "--out", out],
    { cwd: out, encoding: "utf-8" },
  );
  expect(result.status, result.stderr).toBe(0);
  check(path.join(out, "18Test", "pdf"));
});

const launch = () =>
  electron.launch({
    args: [
      main,
      `--user-data-dir=${path.join(out, "user-data")}`,
      // Scrollbars that take room, like Linux and Windows, also on a Mac set
      // to show them when scrolling (only for this app, from its arguments)
      ...(process.platform === "darwin"
        ? ["-AppleShowScrollBars", "Always"]
        : []),
      // The CI Linux runner has no setuid chrome-sandbox for Electron. Only
      // there, and only when CI says so, never in a real run
      ...(process.platform === "linux" && process.env.CI
        ? ["--no-sandbox"]
        : []),
    ],
  });

test("export › app › pdf", async () => {
  const dir = path.join(out, "files");
  fs.mkdirSync(dir);
  app = await launch();
  // The folder is chosen without a native dialog, what is shown in the file
  // manager is recorded
  await app.evaluate(({ dialog, shell }, folder) => {
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [folder],
    });
    shell.showItemInFolder = (file) => {
      globalThis.shown = [...(globalThis.shown ?? []), file];
    };
  }, dir);

  const window = await app.firstWindow();
  await window.setViewportSize({ width: 1280, height: 900 });
  await window.evaluate(() => {
    window.location.hash = "#/games/18Test/map";
  });
  await window.getByRole("button", { name: "Export" }).click();
  await window.getByRole("menuitem", { name: "Export options" }).click();

  const panel = window.getByRole("dialog");
  const documents = panel.getByRole("group", { name: "Documents" });
  for (const box of await documents.getByRole("checkbox").all()) {
    const text = await box.evaluate((el) => el.nextElementSibling.innerText);
    await box.setChecked(text.toLowerCase() === "map");
  }

  await panel.getByRole("button", { name: "Choose folder" }).click();
  await expect(panel.getByText(dir)).toBeVisible();
  await panel.getByRole("button", { name: "Export", exact: true }).click();
  await expect(window.getByText(/^Exported \d+ files to /)).toBeVisible({
    timeout: 150_000,
  });

  // The same tree as the CLI: <folder>/<id>/pdf/
  const game = path.join(dir, "18Test");
  expect(fs.readdirSync(game)).toEqual(["pdf"]);
  // The setting is off: nothing is shown in the file manager
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(await app.evaluate(() => globalThis.shown ?? [])).toEqual([]);
  check(path.join(game, "pdf"));
});
