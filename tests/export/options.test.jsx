import { screen, waitFor, within } from "@testing-library/react";
import axe from "axe-core";
import { page } from "vitest/browser";

import { DOCS } from "@/export/select.js";
import { selectLatestAlert } from "@/state";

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

const result = { done: 3, total: 3, failed: [], cancelled: false };

beforeEach(async () => {
  await page.viewport(1280, 900);
  Object.assign(api, {
    addRecent: vi.fn(),
    checkForUpdates: vi.fn(),
    deleteGame: vi.fn(),
    downloadUpdate: vi.fn(),
    loadPlatformAndVersions: vi.fn().mockReturnValue({
      platform: "darwin",
      versions: {},
    }),
    loadSummaries: vi.fn().mockResolvedValue({}),
    openGame: vi.fn(),
    saveGamePath: vi.fn(),
    cancelExport: vi.fn(),
    chooseExportFolder: vi.fn().mockResolvedValue("/home/me/boxes"),
    export: vi.fn().mockResolvedValue(result),
    loadConfig: vi.fn().mockResolvedValue({ config: {}, versions: {} }),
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

const requested = () => api.export.mock.calls.at(-1)[0];

const openOptions = async (route = "/games/18Test/map", options) => {
  const view = renderApp(route, options);
  const { user } = view;
  await screen.findByTestId("game-18Test-map");
  await user.click(await screen.findByRole("button", { name: "Export" }));
  await user.click(
    await screen.findByRole("menuitem", { name: "Export options" }),
  );
  const panel = await screen.findByRole("dialog", { name: "Export 18Test" });
  return { ...view, panel };
};

const checkbox = (panel, name) => within(panel).getByRole("checkbox", { name });
const exportButton = (panel) =>
  within(panel).getByRole("button", { name: /^Export(ing)?$/ });

describe("open the export folder setting", () => {
  afterEach(() => {
    caps.electron = true;
  });

  it("is a switch in the app that turns the setting on and off", async () => {
    const { user, store } = renderApp("/settings", { settings: {} });
    const toggle = await screen.findByRole("switch", {
      name: "Open the folder after exporting",
    });
    expect(toggle).not.toBeChecked();

    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(store.getState().settings).toEqual({ openExportFolder: true });

    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(store.getState().settings).toEqual({});
  });

  it("is not on the web", async () => {
    caps.electron = false;
    renderApp("/settings", { settings: {} });
    await screen.findByTestId("settings");
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});

describe("export options", () => {
  it("opens from the export menu with the documents and options", async () => {
    const { user } = renderApp("/games/18Test/map");
    await screen.findByTestId("game-18Test-map");
    await user.click(await screen.findByRole("button", { name: "Export" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Export options" }),
    );

    const panel = await screen.findByRole("dialog", { name: "Export 18Test" });
    // Every export is a pdf, there are no formats to choose
    expect(
      within(panel).queryByRole("group", { name: "Formats" }),
    ).not.toBeInTheDocument();
    // Every page of the game is chosen
    const documents = within(
      within(panel).getByRole("group", { name: "Documents" }),
    ).getAllByRole("checkbox");
    expect(documents.length).toBeGreaterThan(5);
    expect(documents.map((box) => box.id).sort()).toEqual(
      DOCS.map((page) => `export-doc-${page}`).sort(),
    );
    expect(
      documents.every((box) => box.getAttribute("aria-checked") === "true"),
    ).toBe(true);
    expect(
      within(panel).getByText("A folder is asked for when you export"),
    ).toBeInTheDocument();
  });

  it("does not ask to show the folder unless the setting is on", async () => {
    const { user, panel } = await openOptions();
    await user.click(exportButton(panel));
    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    expect(requested().reveal).toBe(false);
  });

  it("asks to show the folder when the setting is on", async () => {
    const { user, panel } = await openOptions("/games/18Test/map", {
      settings: { openExportFolder: true },
    });
    await user.click(exportButton(panel));
    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    expect(requested().reveal).toBe(true);
  });

  it("exports the chosen files with the chosen options", async () => {
    const { user, panel } = await openOptions();
    await user.click(checkbox(panel, "Cards"));
    await user.click(
      within(panel).getByRole("button", { name: "Choose folder" }),
    );
    expect(
      await within(panel).findByText("/home/me/boxes"),
    ).toBeInTheDocument();

    // Paginated pdfs are not an option
    expect(
      within(panel).queryByRole("switch", { name: "Paginated pdfs" }),
    ).not.toBeInTheDocument();
    await user.click(exportButton(panel));

    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    const request = requested();
    expect(request).toMatchObject({ id: "18Test", out: "/home/me/boxes" });
    const formats = new Set(request.jobs.map(({ format }) => format));
    expect([...formats]).toEqual(["pdf"]);
    const names = request.jobs.map(({ path }) => path);
    expect(names).toContain("pdf/18test-map.pdf");
    // A paginated pdf of what does not fit on one page, and no cards
    expect(names).toContain("pdf/18test-map-paginated.pdf");
    expect(names).not.toContain("pdf/18test-par-paginated.pdf");
    expect(names.some((name) => name.includes("card"))).toBe(false);
    // The panel closes when the export is over
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Export 18Test" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("asks for a document", async () => {
    const { user, panel } = await openOptions();
    const documents = within(
      within(panel).getByRole("group", { name: "Documents" }),
    ).getAllByRole("checkbox");
    for (const box of documents) await user.click(box);

    expect(
      within(panel).getByText("Choose at least one document"),
    ).toBeVisible();
    expect(exportButton(panel)).toBeDisabled();
  });

  it("exports every layout when asked", async () => {
    const { user, panel } = await openOptions();
    const layouts = within(panel).getByRole("switch", {
      name: "Every layout of a sheet",
    });
    expect(layouts).not.toBeChecked();
    await user.click(layouts);
    await user.click(exportButton(panel));

    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    expect(requested().jobs.map(({ path }) => path)).toContain(
      "pdf/18test-cards-free.pdf",
    );
  });

  it("starts with every layout when the config exports them", async () => {
    const { panel } = await openOptions(undefined, {
      config: { export: { allLayouts: true } },
    });

    expect(
      within(panel).getByRole("switch", { name: "Every layout of a sheet" }),
    ).toBeChecked();
  });

  it("exports the current layout when every layout is turned off", async () => {
    const { user, panel } = await openOptions(undefined, {
      config: { export: { allLayouts: true } },
    });
    await user.click(
      within(panel).getByRole("switch", { name: "Every layout of a sheet" }),
    );
    await user.click(exportButton(panel));

    await waitFor(() => expect(api.export).toHaveBeenCalledTimes(1));
    const names = requested().jobs.map(({ path }) => path);
    expect(names).toContain("pdf/18test-cards.pdf");
    expect(names).not.toContain("pdf/18test-cards-free.pdf");
  });

  it("shows the export in progress, and cancels it", async () => {
    let finish;
    api.export.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { user, panel } = await openOptions();

    await user.click(exportButton(panel));

    expect(
      await within(panel).findByRole("button", { name: "Exporting" }),
    ).toBeDisabled();
    expect(checkbox(panel, "Map")).toBeDisabled();
    await user.click(
      within(panel).getByRole("button", { name: "Cancel export" }),
    );
    expect(api.cancelExport).toHaveBeenCalledTimes(1);

    // The panel has the cancel button, so escape does not close it meanwhile
    await user.keyboard("{Escape}");
    expect(panel).toBeInTheDocument();

    finish({ done: 1, total: 3, failed: [], cancelled: true });
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Export 18Test" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("stays open when the dialog was cancelled", async () => {
    api.export.mockResolvedValue({
      done: 0,
      total: 0,
      failed: [],
      cancelled: true,
    });
    const { user, panel } = await openOptions();

    await user.click(exportButton(panel));

    await waitFor(() => expect(exportButton(panel)).toBeEnabled());
    expect(panel).toBeInTheDocument();
  });

  it("alerts when the export fails to start, and stays open", async () => {
    api.export.mockRejectedValue(new Error("No windows"));
    const { user, panel, store } = await openOptions();

    await user.click(exportButton(panel));

    await waitFor(() =>
      expect(selectLatestAlert(store.getState())).toMatchObject({
        title: "Export failed",
        message: "No windows",
        type: "error",
      }),
    );
    expect(exportButton(panel)).toBeEnabled();
  });

  it("closes with escape", async () => {
    const { user } = await openOptions();

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Export 18Test" }),
      ).not.toBeInTheDocument(),
    );
  });

  describe("keyboard and accessibility", () => {
    it("is reached and changed with the keyboard", async () => {
      const { user, panel } = await openOptions();

      // Focus is inside the panel, and tab walks its controls in order
      // eslint-disable-next-line testing-library/no-node-access
      expect(panel).toContainElement(document.activeElement);
      const order = [];
      for (let i = 0; i < 40; i++) {
        await user.tab();
        const { activeElement } = document;
        if (!panel.contains(activeElement)) break;
        order.push(activeElement.id || activeElement.textContent);
      }
      expect(order.slice(0, 2)).toEqual([
        "export-doc-background",
        "export-doc-cards",
      ]);
      expect(order).toContain("Choose folder");

      // Space toggles the focused checkbox
      checkbox(panel, "Map").focus();
      await user.keyboard(" ");
      expect(checkbox(panel, "Map")).not.toBeChecked();
    });

    it("has every control labelled and no serious violations", async () => {
      const { panel } = await openOptions();

      const results = await axe.run(panel, {
        // The panel is a dialog over a page: its contrast and landmark rules
        // are about the page
        rules: { region: { enabled: false } },
      });

      expect(
        results.violations
          .filter(({ impact }) => ["serious", "critical"].includes(impact))
          .map(({ id, nodes }) => ({ id, nodes: nodes.map((n) => n.target) })),
      ).toEqual([]);
    });
  });
});
