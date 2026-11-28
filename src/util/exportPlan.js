import { mergeDeepRight, uniq } from "ramda";

import { documents } from "@/export/documents.js";
import { exportJobs, formatFolder } from "@/export/names.js";
import { layoutsOfConfig, resolveExportOptions } from "@/export/options.js";
import { renderSlug } from "@/export/render.js";
import { DOCS, docPage, selectDocs } from "@/export/select.js";
import schema from "@/schemas/config.schema.json";
import { assetTotals } from "@/util/assetNames";
import { resolveConfig } from "@/util/resolveConfig";

// The custom images that go with a request: those of a game that is not a file
// of the app (a bundled or browser game). The main process reads the folder of
// a file game itself and ignores what the page sends, so nothing is sent.
const requestAssets = (game, assets) =>
  assets && game.meta?.type !== "electron" && assetTotals(assets).count > 0
    ? { assets }
    : {};

const layouts = (name) => schema.properties[name].properties.layout.enum;

// What the export list needs that the CLI loads from disk. The routes are the
// ones of the game in render mode, where the capture windows show it.
const exportData = (game) => ({
  slug: renderSlug(game.meta.id),
  layouts: {
    cards: layouts("cards"),
    tiles: layouts("tiles"),
    tokens: layouts("tokens"),
  },
  plainSheetNames: true,
});

// The layers of the config the export starts from, as useConfig has them:
// { defaultConfig, userConfig, storedConfig }. The capture windows get
// the layers below the URL parameters and the game's own config, the page
// puts the rest on top, so the list is planned with the same config.
const baseConfig = ({ defaultConfig, userConfig, storedConfig }, game) =>
  resolveConfig({
    defaults: defaultConfig,
    user: userConfig,
    stored: storedConfig,
    gameConfig: game.config,
  }).config;

// The pages of a game that can be exported (see DOCS), for the options
export const exportPages = (game, layers) =>
  uniq(
    documents(game, baseConfig(layers, game), exportData(game)).map(docPage),
  ).filter((page) => DOCS.includes(page));

// If the config exports every layout of a sheet
export const allLayouts = (game, layers) =>
  !!baseConfig(layers, game).export?.allLayouts;

// The options of an export of the game, in the order of the `exports` field of
// the game (see resolveExportOptions): the game's `exports` and what the user
// chose. userOptions are { docs, layouts, variation }, with what is left out
// coming from the layers below. A variation of null is every variation, also
// when the game's `exports` has one.
const resolveOptions = (game, layers, userOptions = {}) =>
  resolveExportOptions({
    game: game.exports,
    user: {
      ...userOptions,
      layouts:
        userOptions.layouts ??
        layoutsOfConfig(
          mergeDeepRight(layers.userConfig || {}, layers.storedConfig || {}),
        ),
    },
  });

// What the options panel starts with: the options of the export before the
// user changes any. docs is every page of the game when `exports` has none,
// variation is null for every variation (also when `exports` has one that
// the game does not have).
export const exportDefaults = (game, layers) => {
  const options = resolveOptions(game, layers);
  const pages = exportPages(game, layers);
  return {
    docs: options.docs ? pages.filter((p) => options.docs.includes(p)) : pages,
    layouts: options.layouts ?? (allLayouts(game, layers) ? "all" : "current"),
    background: options.background,
    variation:
      Array.isArray(game.map) && options.variation < game.map.length
        ? options.variation
        : null,
  };
};

// What the main process exports for a game: { id, game, config, jobs }, see
// createExportService. The options are
//   docs       the pages to export (exportPages), all when left out
//   layouts    "all" for a sheet of every layout, "current" for the one config
//              has, as config says when left out
//   variation  only this map variation
// What is left out is the `exports` of the game (resolveExportOptions).
// Every file is a pdf.
export const planExport = (game, layers, userOptions, assets) => {
  const options = resolveOptions(game, layers, userOptions);
  const { docs, variation } = options;
  let config = baseConfig(layers, game);
  if (options.layouts) {
    config = mergeDeepRight(config, {
      export: { allLayouts: options.layouts === "all" },
    });
  }
  const data = exportData(game);
  const jobs = formatFolder(
    exportJobs(
      game,
      selectDocs(documents(game, config, data), { docs, variation }),
    ),
  );

  return {
    id: game.meta.id,
    game,
    config: mergeDeepRight(layers.userConfig, layers.storedConfig),
    jobs,
    ...requestAssets(game, assets),
  };
};
