import { games } from "@/data";
import defaultConfig from "@/defaults.json";
import { DOCS } from "@/export/select.js";
import { validateRequest } from "@/export/service.js";
import { exportDefaults, exportPages, planExport } from "@/util/exportPlan";

// 18Test as the app has it loaded
const game = {
  ...games["18Test"],
  meta: { id: "18Test", type: "bundled", slug: "18Test" },
};

const layers = (storedConfig = {}) => ({
  defaultConfig,
  userConfig: {},
  storedConfig,
});

const paths = (request) => request.jobs.map(({ path }) => path);

describe("planExport", () => {
  it("exports the layout of the config with current, also when the config exports every layout", () => {
    const request = planExport(game, layers({ export: { allLayouts: true } }), {
      docs: ["cards"],
      layouts: "current",
    });

    expect(paths(request)).toEqual(["pdf/18test-cards.pdf"]);
  });

  it("exports every layout with all, also when the config does not", () => {
    const request = planExport(
      game,
      layers({ export: { allLayouts: false } }),
      {
        docs: ["cards"],
        layouts: "all",
      },
    );

    expect(paths(request)).toEqual(
      expect.arrayContaining([
        "pdf/18test-cards-free.pdf",
        "pdf/18test-cards-miniEuroDie.pdf",
        "pdf/18test-cards-dtgDie.pdf",
      ]),
    );
    expect(paths(request)).not.toContain("pdf/18test-cards.pdf");
  });

  it("follows the config without a layouts choice", () => {
    const request = planExport(game, layers({ export: { allLayouts: true } }), {
      docs: ["cards"],
    });

    expect(paths(request)).toContain("pdf/18test-cards-free.pdf");
  });

  it("follows the config of the game only when the user allows it", () => {
    const options = { docs: ["cards"] };

    expect(paths(planExport(game, layers(), options))).not.toContain(
      "pdf/18test-cards-free.pdf",
    );
    expect(
      paths(planExport(game, layers({ allowGameConfig: true }), options)),
    ).toContain("pdf/18test-cards-free.pdf");
  });
});

// The renderer plans, the main process checks and runs: what is planned must be
// a request the main process takes, and survive being sent over IPC
describe("exportPages", () => {
  it("only has pages that can be exported", () => {
    expect(exportPages(game, layers()).sort()).toEqual([...DOCS].sort());
  });
});

describe("planned requests", () => {
  it("are valid, and every file is a pdf", () => {
    const request = planExport(game, layers(), {});

    expect(new Set(request.jobs.map(({ format }) => format))).toEqual(
      new Set(["pdf"]),
    );
    expect(() => validateRequest(request)).not.toThrow();
    expect(structuredClone(request)).toEqual(request);
  });
});

describe("the custom images of a request", () => {
  const assets = { icons: { star: "<svg/>" }, logos: {}, trains: {} };
  const empty = { icons: {}, logos: {}, trains: {} };

  it("go with the request of a bundled or browser game, and are valid", () => {
    const request = planExport(game, layers(), {}, assets);
    expect(request.assets).toBe(assets);
    expect(() => validateRequest(request)).not.toThrow();
    expect(structuredClone(request)).toEqual(request);
  });

  it("are left out when there are none", () => {
    expect(planExport(game, layers(), {}).assets).toBeUndefined();
    expect(planExport(game, layers(), {}, empty)).not.toHaveProperty("assets");
  });

  it("are not sent for a game file, the main process reads its folder", () => {
    const file = { ...game, meta: { ...game.meta, type: "electron" } };
    expect(planExport(file, layers(), {}, assets)).not.toHaveProperty("assets");
  });
});

describe("planExport with the exports of a game", () => {
  const exporting = (exports) => ({ ...game, exports });

  it("takes the options of the game over the defaults of the app", () => {
    const request = planExport(exporting({ docs: ["map"] }), layers(), {});

    expect(paths(request)).toContain("pdf/18test-map.pdf");
    expect(paths(request).some((path) => path.includes("card"))).toBe(false);
  });

  it("takes what the user chose over the game", () => {
    const request = planExport(exporting({ docs: ["map"] }), layers(), {
      docs: ["tokens"],
    });

    expect(paths(request)).toEqual(["pdf/18test-tokens.pdf"]);
  });

  it("has the paginated pdf of a page that does not fit on the paper", () => {
    const options = { docs: ["map"] };

    expect(paths(planExport(game, layers(), options))).toEqual([
      "pdf/18test-map.pdf",
      "pdf/18test-map-paginated.pdf",
    ]);
    expect(
      paths(
        planExport(
          game,
          layers({ paper: { width: 5000, height: 5000, margins: 25 } }),
          options,
        ),
      ),
    ).toEqual(["pdf/18test-map.pdf"]);
  });

  it("layers: the config of the user over the game, a choice over both", () => {
    const options = { docs: ["cards"] };
    const every = (request) =>
      paths(request).includes("pdf/18test-cards-free.pdf");

    expect(
      every(planExport(exporting({ layouts: "all" }), layers(), options)),
    ).toBe(true);
    expect(
      every(
        planExport(
          exporting({ layouts: "all" }),
          layers({ export: { allLayouts: false } }),
          options,
        ),
      ),
    ).toBe(false);
    expect(
      every(
        planExport(
          exporting({ layouts: "current" }),
          layers({ export: { allLayouts: false } }),
          { ...options, layouts: "all" },
        ),
      ),
    ).toBe(true);
  });

  it("exports only a variation of the game", () => {
    const variations = {
      ...game,
      map: [game.map, game.map],
      exports: { variation: 1, docs: ["map"] },
    };

    const request = planExport(variations, layers(), {});

    expect(paths(request).length).toBeGreaterThan(0);
    expect(
      request.jobs.every(
        ({ doc }) => doc.variation === undefined || doc.variation === 1,
      ),
    ).toBe(true);
  });

  it("starts the options panel with them", () => {
    const defaults = exportDefaults(
      exporting({ docs: ["map", "tiles"], layouts: "all" }),
      layers(),
    );

    expect(defaults).toEqual({
      docs: ["map", "tiles"],
      layouts: "all",
      variation: null,
    });
  });

  it("starts the options panel with the defaults of the app without them", () => {
    const defaults = exportDefaults(game, layers());

    expect(defaults).toMatchObject({ layouts: "current", variation: null });
    expect(defaults.docs).toEqual(exportPages(game, layers()));
  });
});

describe("the variation of an export", () => {
  const varied = {
    ...game,
    map: [
      { ...game.map, name: "North" },
      { ...game.map, name: "South" },
    ],
  };
  const maps = (request) =>
    paths(request).filter(
      (p) => p.includes("-map-") && !p.includes("paginated"),
    );

  it("starts as the variation of the game file, every one without it", () => {
    expect(exportDefaults(varied, layers()).variation).toBe(null);
    expect(
      exportDefaults({ ...varied, exports: { variation: 1 } }, layers())
        .variation,
    ).toBe(1);
    // A variation the game does not have
    expect(
      exportDefaults({ ...varied, exports: { variation: 5 } }, layers())
        .variation,
    ).toBe(null);
    expect(
      exportDefaults({ ...game, exports: { variation: 1 } }, layers())
        .variation,
    ).toBe(null);
  });

  it("is the one of the game file, or the one that is chosen, or every one with null", () => {
    const withFile = { ...varied, exports: { variation: 1 } };
    const options = { docs: ["map"] };

    expect(maps(planExport(withFile, layers(), options))).toEqual([
      "pdf/18test-map-1.pdf",
    ]);
    expect(
      maps(planExport(withFile, layers(), { ...options, variation: 0 })),
    ).toEqual(["pdf/18test-map-0.pdf"]);
    expect(
      maps(planExport(withFile, layers(), { ...options, variation: null })),
    ).toEqual(["pdf/18test-map-0.pdf", "pdf/18test-map-1.pdf"]);
  });
});
