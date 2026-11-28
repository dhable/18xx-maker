import { mergeDeepRight } from "ramda";

import { documents } from "@/export/documents.js";
import { exportJobs, formatFolder } from "@/export/names.js";
import { resolveExportOptions } from "@/export/options.js";
import { renderSlug } from "@/export/render.js";
import { selectDocs } from "@/export/select.js";
import { assetTotals } from "@/util/assetNames";
import { resolveConfig } from "@/util/resolveConfig";

// The custom images that go with a request: those of a game that is not a file
// of the app (a bundled or browser game). The main process reads the folder of
// a file game itself and ignores what the page sends, so nothing is sent.
const requestAssets = (game, assets) =>
  assets && game.meta?.type !== "electron" && assetTotals(assets).count > 0
    ? { assets }
    : {};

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

// What the options panel starts with: the options of the export before the
// user changes any. variation is null for every variation (also when the
// `exports` of the game has one that the game does not have).
export const exportDefaults = (game) => {
  const { variation } = resolveExportOptions({ game: game.exports });
  return {
    variation:
      Array.isArray(game.map) && variation < game.map.length ? variation : null,
  };
};

// What the main process exports for a game: { id, game, config, jobs }, see
// createExportService. The options are { variation }: only this map
// variation, every one when it is null. What is left out is the `exports` of
// the game (resolveExportOptions). Every file is a pdf of the map.
export const planExport = (game, layers, userOptions, assets) => {
  const { variation } = resolveExportOptions({
    game: game.exports,
    user: userOptions,
  });
  const data = { slug: renderSlug(game.meta.id) };
  const jobs = formatFolder(
    exportJobs(
      game,
      selectDocs(documents(game, baseConfig(layers, game), data), {
        variation,
      }),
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
