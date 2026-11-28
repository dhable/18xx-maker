import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { createPool } from "#export/pool";
import { createExportService, validateRequest } from "#export/service";
import { createFileSink } from "#export/sink";

// A slot is a hidden window with a page: it answers the Chrome DevTools
// commands of the capture like a page that is ready
const fakeSlot = ({ state = "ready", hang } = {}) => ({
  close: vi.fn(async () => {}),
  load: vi.fn((route) => {
    if (hang) return new Promise(() => {});
    return Promise.resolve(route);
  }),
  send: async (method) => {
    if (method === "Page.printToPDF") return { stream: "s" };
    if (method === "IO.read") {
      return { data: btoa("%PDF"), base64Encoded: true, eof: true };
    }
    return {};
  },
  evaluate: async () => state,
});

const job = (name, format = "pdf", route = "/games/render:18Test/map") => ({
  format,
  path: name,
  doc: { route, query: {} },
});

const request = (overrides = {}) => ({
  id: "18Test",
  game: { info: { title: "18Test" } },
  config: {},
  jobs: [job("a.pdf"), job("b.pdf")],
  ...overrides,
});

let tmp;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "18xx-service-"));
});
afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

const setup = ({ slot, ...overrides } = {}) => {
  const slots = [];
  const ui = { progress: vi.fn(), alert: vi.fn() };
  const opened = [];
  const parts = {
    dialogs: {
      chooseFolder: vi.fn(async () => tmp),
    },
    openPool: vi.fn((input) => {
      opened.push(input);
      return createPool({
        size: 2,
        open: async () => {
          const next = fakeSlot(slot);
          slots.push(next);
          return next;
        },
      });
    }),
    createSink: createFileSink,
    show: vi.fn(),
    concurrency: 2,
    pageOptions: { pollMs: 1 },
    ...overrides,
  };
  return { service: createExportService(parts), ui, slots, opened, ...parts };
};

// The files go in the folder of the game in the chosen folder
const gameDir = () => path.join(tmp, "18Test");
const files = () => fs.readdirSync(gameDir()).sort();

describe("run", () => {
  it("asks for a folder, captures the files into it and shows the result", async () => {
    const { service, ui, dialogs, show, opened } = setup();

    const result = await service.run(1, request({ reveal: true }), ui);

    expect(dialogs.chooseFolder).toHaveBeenCalledTimes(1);
    expect(files()).toEqual(["a.pdf", "b.pdf"]);
    expect(fs.readFileSync(path.join(gameDir(), "a.pdf"), "utf-8")).toBe(
      "%PDF",
    );
    expect(result).toEqual({
      done: 2,
      total: 2,
      failed: [],
      cancelled: false,
      out: gameDir(),
    });
    expect(opened).toEqual([
      { id: "18Test", game: expect.any(Object), config: {} },
    ]);
    expect(ui.progress).toHaveBeenLastCalledWith(
      "Game Exporting",
      "2/2 - b.pdf",
      100,
    );
    expect(ui.alert).toHaveBeenCalledWith(
      "Game Exported",
      `Exported 2 files to ${gameDir()}`,
      "success",
    );
    expect(show).toHaveBeenCalledWith(
      gameDir(),
      expect.stringMatching(/\.pdf$/),
    );
  });

  it.each([[undefined], [false]])(
    "does not show the folder when reveal is %s",
    async (reveal) => {
      const { service, ui, show } = setup();

      const result = await service.run(1, request({ reveal }), ui);

      expect(result.done).toBe(2);
      expect(show).not.toHaveBeenCalled();
    },
  );

  it("uses the folder it is given without asking", async () => {
    const { service, ui, dialogs } = setup();

    await service.run(1, request({ out: tmp }), ui);

    expect(dialogs.chooseFolder).not.toHaveBeenCalled();
    expect(files()).toEqual(["a.pdf", "b.pdf"]);
  });

  it("keeps a game id that is not a name inside the chosen folder", async () => {
    const { service, ui } = setup();

    const result = await service.run(1, request({ id: "../evil" }), ui);

    expect(result.out).toBe(path.join(tmp, "__evil"));
    expect(fs.readdirSync(tmp)).toEqual(["__evil"]);
  });

  it("captures nothing when the dialog is cancelled", async () => {
    const { service, ui, dialogs, openPool } = setup();
    dialogs.chooseFolder.mockResolvedValue(undefined);

    const result = await service.run(1, request(), ui);

    expect(result).toEqual({ done: 0, total: 0, failed: [], cancelled: true });
    expect(openPool).not.toHaveBeenCalled();
    expect(ui.alert).not.toHaveBeenCalled();
    // The export is over, the next one can start
    dialogs.chooseFolder.mockResolvedValue(tmp);
    expect((await service.run(1, request(), ui)).done).toBe(2);
  });

  it("reports the files that fail and keeps the others", async () => {
    const { service, ui, show } = setup();

    const result = await service.run(
      1,
      request({
        reveal: true,
        jobs: [
          job("a.pdf"),
          // A folder where a file already is can not be written
          job("a.pdf/x.pdf"),
          job("c.pdf"),
        ],
      }),
      ui,
    );

    expect(files()).toEqual(["a.pdf", "c.pdf"]);
    expect(result.done).toBe(2);
    expect(result.failed).toEqual([
      { path: "a.pdf/x.pdf", message: expect.any(String) },
    ]);
    expect(ui.alert).toHaveBeenCalledWith(
      "Export Failed",
      expect.stringContaining("1 of 3 files failed, a.pdf/x.pdf"),
      "error",
    );
    expect(show).toHaveBeenCalled();
  });

  it("refuses a request with a file outside of the folder, writing nothing", async () => {
    const { service, ui } = setup();

    await expect(
      service.run(1, request({ jobs: [job("a.pdf"), job("../evil.pdf")] }), ui),
    ).rejects.toThrow("a file is not valid");
    expect(fs.readdirSync(tmp)).toEqual([]);
  });

  it("fails a document whose page has nothing to show, and replaces its window", async () => {
    const { service, ui, slots } = setup({ slot: { state: "empty" } });

    const result = await service.run(1, request(), ui);

    expect(result.failed.map(({ path: name }) => name).sort()).toEqual([
      "a.pdf",
      "b.pdf",
    ]);
    expect(result.failed[0].message).toContain("nothing to show");
    expect(fs.readdirSync(tmp)).toEqual([]);
    expect(slots.every(({ close }) => close.mock.calls.length === 1)).toBe(
      true,
    );
  });

  it("closes the windows when the export is over", async () => {
    const { service, ui, slots } = setup();

    await service.run(1, request(), ui);

    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every(({ close }) => close.mock.calls.length === 1)).toBe(
      true,
    );
  });

  describe("cancelling", () => {
    // Windows that never finish loading
    const hung = () => setup({ slot: { hang: true } });
    const started = (slots, count) =>
      vi.waitFor(() => expect(slots.length).toBeGreaterThanOrEqual(count));

    it("stops an export in progress and closes its windows", async () => {
      const { service, ui, slots, show } = hung();
      const running = service.run(
        7,
        request({
          reveal: true,
          jobs: [job("a.pdf"), job("b.pdf"), job("c.pdf")],
        }),
        ui,
      );
      await started(slots, 2);
      expect(service.isRunning(7)).toBe(true);

      service.cancel(7);
      const result = await running;

      expect(result).toMatchObject({ done: 0, cancelled: true, failed: [] });
      expect(slots.every(({ close }) => close.mock.calls.length === 1)).toBe(
        true,
      );
      expect(show).not.toHaveBeenCalled();
      expect(ui.alert).toHaveBeenCalledWith(
        "Export Cancelled",
        expect.stringContaining("Exported 0 of 3 files"),
        "warning",
      );
      expect(service.isRunning(7)).toBe(false);
    });

    it("cancels the exports of every window when the app quits during one", async () => {
      const { service, ui, slots } = hung();
      const a = service.run(1, request(), ui);
      const b = service.run(2, request(), ui);
      await started(slots, 2);

      service.cancelAll();

      expect(await a).toMatchObject({ cancelled: true });
      expect(await b).toMatchObject({ cancelled: true });
    });

    it("does not capture when cancelled while a dialog is open", async () => {
      const { service, ui, dialogs, openPool } = setup();
      let choose;
      dialogs.chooseFolder.mockImplementation(
        () => new Promise((resolve) => (choose = resolve)),
      );

      const running = service.run(1, request(), ui);
      service.cancel(1);
      choose(tmp);

      expect(await running).toMatchObject({ cancelled: true });
      expect(openPool).not.toHaveBeenCalled();
    });

    it("does nothing for a window that does not export", () => {
      const { service } = setup();

      expect(() => service.cancel(99)).not.toThrow();
      expect(() => service.cancelAll()).not.toThrow();
    });
  });

  it("runs one export at a time for a window", async () => {
    const { service, ui, slots } = setup({ slot: { hang: true } });
    const running = service.run(1, request(), ui);
    await vi.waitFor(() => expect(slots.length).toBeGreaterThan(0));

    await expect(service.run(1, request(), ui)).rejects.toThrow(
      "already running",
    );
    service.cancel(1);
    await running;
    expect(service.isRunning(1)).toBe(false);
  });
});

describe("custom images", () => {
  const SVG = "<svg/>";
  const sent = { icons: { page: SVG }, logos: {}, trains: {} };
  const folder = { icons: { folder: SVG }, logos: {}, trains: {} };

  it("gives the capture windows the images of the request", async () => {
    const { service, ui, opened } = setup();
    await service.run(1, request({ assets: sent }), ui);
    expect(opened[0].assets).toBe(sent);
  });

  it("has no images when the request has none", async () => {
    const { service, ui, opened } = setup();
    await service.run(1, request(), ui);
    expect(opened[0].assets).toBeUndefined();
  });

  it("uses what the main process reads for a game with a folder, not the request's", async () => {
    const assetsOf = vi.fn(() => folder);
    const { service, ui, opened } = setup({ assetsOf });
    const asked = request({ assets: sent });

    await service.run(1, asked, ui);

    expect(assetsOf).toHaveBeenCalledWith(asked);
    expect(opened[0].assets).toBe(folder);
  });

  it("does not even check the images a page sent for such a game", async () => {
    const { service, ui, opened } = setup({ assetsOf: () => folder });
    await service.run(1, request({ assets: { icons: { "../x": 5 } } }), ui);
    expect(opened[0].assets).toBe(folder);
  });

  it("uses the request's for a game that has no folder", async () => {
    const { service, ui, opened } = setup({ assetsOf: () => undefined });
    await service.run(1, request({ assets: sent }), ui);
    expect(opened[0].assets).toBe(sent);
  });

  it("refuses images over the caps from a page, writing nothing", async () => {
    const { service, ui, openPool } = setup();
    await expect(
      service.run(1, request({ assets: { icons: { "../x": SVG } } }), ui),
    ).rejects.toThrow("Invalid export: the custom images");
    expect(openPool).not.toHaveBeenCalled();
    expect(fs.readdirSync(tmp)).toEqual([]);
  });

  it("validates the shape of the images", () => {
    for (const assets of [
      null,
      [],
      "x",
      { sounds: {} },
      { icons: { a: 5 } },
      { icons: { "a b": SVG } },
      { trains: { a: "data:image/png;base64,@@" } },
    ]) {
      expect(() => validateRequest(request({ assets }))).toThrow(
        "the custom images",
      );
    }
    expect(() => validateRequest(request({ assets: sent }))).not.toThrow();
  });
});

describe("validateRequest", () => {
  it("accepts reveal as a boolean only", () => {
    expect(() => validateRequest(request({ reveal: true }))).not.toThrow();
    expect(() => validateRequest(request({ reveal: false }))).not.toThrow();
    for (const reveal of ["yes", 1, null]) {
      expect(() => validateRequest(request({ reveal }))).toThrow(
        "reveal must be true or false",
      );
    }
  });

  const bad = (overrides, message) =>
    expect(() => validateRequest(request(overrides))).toThrow(message);

  it("accepts a planned request", () => {
    expect(() => validateRequest(request())).not.toThrow();
  });

  it("refuses what is not a request", () => {
    expect(() => validateRequest(null)).toThrow("no request");
    bad({ game: undefined }, "no game");
    bad({ id: "" }, "no game id");
    bad({ jobs: [] }, "no files");
    bad({ jobs: "x" }, "no files");
  });

  it("refuses a file that is not valid", () => {
    expect.hasAssertions();
    bad({ jobs: [job("a.pdf", "gif")] }, "a file is not valid");
    bad({ jobs: [job("a.png", "png")] }, "a file is not valid");
    bad({ jobs: [job("a.pdf", "pdf", "https://example.com/")] }, "not valid");
    bad({ jobs: [{ ...job("a.pdf"), path: 4 }] }, "not valid");
  });

  it("refuses a file name that leaves the output folder", () => {
    expect.hasAssertions();
    for (const name of [
      "../x.pdf",
      "a/../../x.pdf",
      "..\\x.pdf",
      "a\\..\\x.pdf",
      "/etc/x.pdf",
      "\\x.pdf",
      "C:\\x.pdf",
      "c:x.pdf",
      "a\0.pdf",
      "",
    ]) {
      bad({ jobs: [job(name)] }, "a file is not valid");
    }
    for (const name of ["..foo.pdf", "a/..b/c.png", "a..b.pdf"]) {
      expect(() =>
        validateRequest(request({ jobs: [job(name)] })),
      ).not.toThrow();
    }
  });
});
