import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";

import { initialState, rootReducer } from "@/state";
import { MAX_FILES, MAX_SVG_BYTES, emptyAssets } from "@/util/assetNames";
import { sanitizeAssets } from "@/util/assets";

const SVG =
  '<svg viewBox="0 0 10 10"><path class="color-main" d="M0 0h5v5z"/></svg>';

const assets = () => {
  const map = emptyAssets();
  map.icons.star = SVG;
  map.logos.crest = SVG;
  return map;
};

describe("sanitizeAssets", () => {
  it("keeps good images and drops the rest", () => {
    const map = {
      icons: {
        star: SVG,
        "-bad": SVG,
        con: SVG,
        script:
          '<svg xmlns="http://www.w3.org/2000/svg"><script>x</script></svg>',
        text: "not svg",
        number: 5,
      },
      logos: { crest: SVG },
      // The PNG train images of an older release are no kind any more
      trains: { loco: "data:image/png;base64,AAAA" },
      extra: { a: SVG },
    };
    const clean = sanitizeAssets(map);
    expect(Object.keys(clean.icons)).toEqual(["star"]);
    expect(Object.keys(clean.logos)).toEqual(["crest"]);
    expect(clean).not.toHaveProperty("trains");
    expect(clean).not.toHaveProperty("extra");
  });

  it("copes with nothing and with wrong shapes", () => {
    expect(sanitizeAssets(undefined)).toEqual(emptyAssets());
    expect(sanitizeAssets(null)).toEqual(emptyAssets());
    expect(sanitizeAssets({ icons: "x", logos: [], trains: 3 })).toEqual(
      emptyAssets(),
    );
  });

  it("drops a name that only differs in case from an earlier one", () => {
    const clean = sanitizeAssets({ icons: { Star: SVG, star: SVG } });
    expect(Object.keys(clean.icons)).toEqual(["Star"]);
  });

  it("drops images over the size and count limits", () => {
    const big = `<svg viewBox="0 0 1 1"><path d="M0 0"/><!--${"x".repeat(MAX_SVG_BYTES)}--></svg>`;
    expect(Object.keys(sanitizeAssets({ icons: { big } }).icons)).toEqual([]);

    const many = Object.fromEntries(
      Array.from({ length: MAX_FILES + 5 }, (_, i) => [`n${i}`, SVG]),
    );
    expect(Object.keys(sanitizeAssets({ icons: many }).icons)).toHaveLength(
      MAX_FILES,
    );
  });

  it("has maps that do not inherit anything", () => {
    const clean = sanitizeAssets({ icons: { star: SVG } });
    expect(Object.getPrototypeOf(clean.icons)).toBeNull();
    expect(Object.hasOwn(clean.icons, "toString")).toBe(false);
  });
});

describe("the assets of the game on screen", () => {
  it("are read from the state by the slug of the game", async () => {
    const { selectAssets } = await import("@/state/selectors");
    const map = assets();
    const state = {
      ...initialState,
      assets: { "system:a": map, "system:b": emptyAssets() },
      game: { meta: { slug: "system:a" } },
    };
    expect(selectAssets(state)).toBe(map);
    expect(selectAssets({ ...state, game: undefined })).toBeUndefined();
    expect(
      selectAssets({ ...state, game: { meta: { slug: "system:z" } } }),
    ).toBeUndefined();
  });

  it("is not kept in local storage", () => {
    window.localStorage.clear();
    const store = configureStore({ reducer: rootReducer });
    store.dispatch({ type: "SET_ASSETS", slug: "system:a", assets: assets() });
    expect(store.getState().assets["system:a"].icons.star).toBe(SVG);
    expect(Provider).toBeDefined();
    expect(window.localStorage.getItem("assets")).toBeNull();
  });
});
