import { range } from "ramda";

import { addPaginationData } from "../util/index.js";
import { getMapData } from "../util/map.js";
import { getMarketData, getParData, getRevenueData } from "../util/market.js";

// Every document a game can export, in the order they are printed. Inputs are
// plain data:
//   game    the game
//   config  the resolved config (see util/resolveConfig)
//   data    { slug, layouts, plainSheetNames }: the slug the game has on the
//           site (its id), the layouts a config can choose from
//           ({ cards, tokens, tiles }) and if
//           a sheet is named without its layout unless all layouts are
//           exported ("cards", not "cards-single"), like the app does
//
// Each document is
//   id        unique in the list
//   kind      what it is
//   route     where the page is on the site
//   query     the url parameters of the page
//   mode      "single" (one page or sheet) or "paginated"
//   paper     the paper of the config
//   basename  the name of the file, without the game or the extension
//   variation the map variation, for the map documents
//
// Every document is a pdf.
export const documents = (game, config, data) => {
  const { slug } = data;
  const paper = {
    width: config.paper.width,
    height: config.paper.height,
    margins: config.paper.margins,
  };
  const variations = Array.isArray(game.map) ? range(0, game.map.length) : [];
  const docs = [];

  const add = (doc) => {
    docs.push({
      query: {},
      mode: "single",
      paper,
      ...doc,
      route: `/games/${slug}/${doc.route}`,
    });
  };

  // A document, and its paginated version, which is only there when the
  // document does not fit on one page
  const paged = (kind, size, variation) => {
    const suffix = variation === undefined ? "" : `-${variation}`;
    const query = variation === undefined ? {} : { variation };
    add({
      id: `${kind}${suffix}`,
      kind,
      route: kind,
      query,
      basename: `${kind}${suffix}`,
      variation,
    });
    const { pages } = addPaginationData(
      { totalWidth: size.width, totalHeight: size.height },
      config,
    );
    if (pages <= 1) return;
    add({
      id: `${kind}${suffix}/paginated`,
      kind,
      route: kind,
      query: { paginated: "true", ...query },
      mode: "paginated",
      basename: `${kind}${suffix}-paginated`,
      variation,
    });
  };

  // Pages that print more than one element are sheets, with a document for each layout when asked for
  // Tokens have no layout in their name unless there are several, and neither
  // do the other sheets with plainSheetNames
  const sheet = (kind, layoutConfig) => {
    const all = config.export && config.export.allLayouts;
    for (const layout of all ? data.layouts[kind] : [layoutConfig.layout]) {
      add({
        id: `${kind}:${layout}`,
        kind,
        route: kind,
        query: all ? { [`config.${kind}.layout`]: layout } : {},
        basename:
          !all && (kind === "tokens" || data.plainSheetNames)
            ? kind
            : `${kind}-${layout}`,
      });
    }
  };

  // Background
  add({
    id: "background",
    kind: "background",
    route: "background",
    basename: "background",
  });

  // Cards
  if (game.companies || game.privates || game.trains || game.players) {
    sheet("cards", config.cards);
  }

  // Charters
  if (game.companies) {
    add({
      id: "charters",
      kind: "charters",
      route: "charters",
      basename: "charters",
    });
  }

  // Map
  if (game.map) {
    for (const variation of variations.length ? variations : [undefined]) {
      const mapData = getMapData(
        game,
        config.coords,
        config.tiles.mapWidth,
        variation,
      );
      paged(
        "map",
        { width: mapData.totalWidth, height: mapData.totalHeight },
        variation,
      );
    }
  }

  // Market and par
  if (game.stock && game.stock.market) {
    const marketData = getMarketData(game.stock, config);
    paged("market", {
      width: marketData.totalWidth,
      height: marketData.totalHeight,
    });
  }
  if (game.stock && game.stock.par && game.stock.par.values) {
    const parData = getParData(game.stock, config);
    paged("par", { width: parData.totalWidth, height: parData.totalHeight });
  }

  // Revenue
  const revenueData = getRevenueData(game.revenue, config);
  paged("revenue", {
    width: revenueData.totalWidth,
    height: revenueData.totalHeight,
  });

  // Tiles
  if (game.tiles) {
    add({
      id: "tile-manifest",
      kind: "tile-manifest",
      route: "tile-manifest",
      basename: "tile-manifest",
    });
    sheet("tiles", config.tiles);
  }

  // Tokens
  if (game.companies || game.tokens) {
    sheet("tokens", config.tokens);
  }

  return docs;
};
