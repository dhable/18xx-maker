import { games } from "@/data";
import defaultConfig from "@/defaults.json";
import { validateRequest } from "@/export/service.js";
import { exportDefaults, planExport } from "@/util/exportPlan";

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
  it("has the paginated pdf of a page that does not fit on the paper", () => {
    const options = {};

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

  it("plans with the config of the game only when the user allows it", () => {
    const small = { ...game, config: { paper: { width: 300, height: 300 } } };
    expect(paths(planExport(small, layers(), {}))).toEqual(
      paths(planExport(game, layers(), {})),
    );
    expect(
      paths(planExport(small, layers({ allowGameConfig: true }), {})),
    ).toContain("pdf/18test-map-paginated.pdf");
  });

  it("has nothing to export for a game without a map", () => {
    expect(planExport({ ...game, map: undefined }, layers(), {}).jobs).toEqual(
      [],
    );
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
    expect(exportDefaults(varied).variation).toBe(null);
    expect(
      exportDefaults({ ...varied, exports: { variation: 1 } }).variation,
    ).toBe(1);
    // A variation the game does not have
    expect(
      exportDefaults({ ...varied, exports: { variation: 5 } }).variation,
    ).toBe(null);
    expect(
      exportDefaults({ ...game, exports: { variation: 1 } }).variation,
    ).toBe(null);
  });

  it("is the one of the game file, or the one that is chosen, or every one with null", () => {
    const withFile = { ...varied, exports: { variation: 1 } };
    const options = {};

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
