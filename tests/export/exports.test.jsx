import { screen, waitFor, within } from "@testing-library/react";
import { page } from "vitest/browser";

import { renderApp } from "@tests/support/helpers.jsx";

// The electron preload api, faked. It has to exist before the app modules are
// imported.
const api = vi.hoisted(() => {
  window.api = {
    loadPlatformAndVersions: () => ({ platform: "darwin", versions: {} }),
  };
  return window.api;
});

const caps = vi.hoisted(() => ({}));

vi.mock("@/util/capability", async (importOriginal) => {
  Object.assign(caps, (await importOriginal()).default, { electron: true });
  return { default: caps };
});

// 18Test with the `exports` of a game file
vi.mock("@/data", async (importOriginal) => {
  const data = await importOriginal();
  const game = data.games["18Test"];
  return {
    ...data,
    games: {
      ...data.games,
      "18Test": {
        ...game,
        exports: { docs: ["map", "cards"], layouts: "all" },
      },
    },
  };
});

beforeEach(async () => {
  await page.viewport(1280, 900);
  Object.assign(api, {
    addRecent: vi.fn(),
    checkForUpdates: vi.fn(),
    chooseExportFolder: vi.fn(),
    export: vi.fn().mockResolvedValue({ done: 1, total: 1, failed: [] }),
    loadConfig: vi.fn().mockResolvedValue({ config: {}, versions: {} }),
    loadSummaries: vi.fn().mockResolvedValue({}),
    off: vi.fn(),
    onAlert: vi.fn(),
    onAssets: vi.fn(),
    onDownloadProgress: vi.fn(),
    onGame: vi.fn(),
    onProgress: vi.fn(),
    onRedirect: vi.fn(),
    onSave: vi.fn(),
    onMenu: vi.fn(),
    onUpdate: vi.fn(),
  });
});

const openOptions = async (state) => {
  const view = renderApp("/games/18Test/map", state);
  await screen.findByTestId("game-18Test-map");
  await view.user.click(await screen.findByRole("button", { name: "Export" }));
  await view.user.click(
    await screen.findByRole("menuitem", { name: "Export options" }),
  );
  const panel = await screen.findByRole("dialog", { name: "Export 18Test" });
  return { ...view, panel };
};

describe("export options of a game with exports", () => {
  it("starts with what the game file says", async () => {
    const { panel } = await openOptions();

    expect(
      within(panel).queryAllByRole("checkbox", { name: /PNG|SVG|Board18/ }),
    ).toEqual([]);
    const checked = within(
      within(panel).getByRole("group", { name: "Documents" }),
    )
      .getAllByRole("checkbox")
      .filter((box) => box.getAttribute("aria-checked") === "true")
      .map((box) => box.id);
    expect(checked.sort()).toEqual(["export-doc-cards", "export-doc-map"]);
    expect(
      within(panel).getByRole("switch", { name: "Every layout of a sheet" }),
    ).toBeChecked();
  });

  it("exports with them, and with what is changed in the panel on top", async () => {
    const { user, panel } = await openOptions();
    await user.click(
      within(panel).getByRole("switch", { name: "Every layout of a sheet" }),
    );
    await user.click(within(panel).getByRole("button", { name: /^Export$/ }));

    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    const request = api.export.mock.calls[0][0];
    const names = request.jobs.map(({ path }) => path);
    expect(names).toContain("pdf/18test-map.pdf");
    expect(names.some((name) => name.includes("card"))).toBe(true);
    // The game has every layout, and the panel turned it off
    expect(names.some((name) => name.includes("Die"))).toBe(false);
    expect(names.every((name) => name.endsWith(".pdf"))).toBe(true);
    expect(names.some((name) => name.includes("tiles"))).toBe(false);
  });

  it("is overridden by the documents of the panel", async () => {
    const { user, panel } = await openOptions();
    await user.click(within(panel).getByRole("checkbox", { name: "Tokens" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Cards" }));
    await user.click(within(panel).getByRole("button", { name: /^Export$/ }));

    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    const request = api.export.mock.calls[0][0];
    const names = request.jobs.map(({ path }) => path);
    expect(names.some((name) => name.includes("tokens"))).toBe(true);
    expect(names).toContain("pdf/18test-map.pdf");
    expect(names).toContain("pdf/18test-map-paginated.pdf");
    expect(names.some((name) => name.includes("cards"))).toBe(false);
  });
});
