import { range } from "ramda";

import { addPaginationData } from "../util/index.js";
import { getMapData } from "../util/map.js";

// Every document a game can export, in the order they are printed: the map
// of each variation, and its paginated version when it does not fit on one
// page of the paper. Inputs are plain data:
//   game    the game
//   config  the resolved config (see util/resolveConfig)
//   data    { slug }: the slug the game has on the site (its id)
//
// Each document is
//   id        unique in the list
//   kind      what it is ("map")
//   route     where the page is on the site
//   query     the url parameters of the page
//   mode      "single" (one page) or "paginated"
//   paper     the paper of the config
//   basename  the name of the file, without the game or the extension
//   variation the map variation, for a game with more than one map
//
// Every document is a pdf.
export const documents = (game, config, data) => {
  const { slug } = data;
  const paper = {
    width: config.paper.width,
    height: config.paper.height,
    margins: config.paper.margins,
  };
  const docs = [];
  if (!game.map) return docs;

  const add = (doc) => {
    docs.push({
      query: {},
      mode: "single",
      paper,
      ...doc,
      route: `/games/${slug}/${doc.route}`,
    });
  };

  const variations = Array.isArray(game.map)
    ? range(0, game.map.length)
    : [undefined];
  for (const variation of variations) {
    const { totalWidth, totalHeight } = getMapData(
      game,
      config.coords,
      config.tiles.mapWidth,
      variation,
    );
    const suffix = variation === undefined ? "" : `-${variation}`;
    const query = variation === undefined ? {} : { variation };
    add({
      id: `map${suffix}`,
      kind: "map",
      route: "map",
      query,
      basename: `map${suffix}`,
      variation,
    });
    const { pages } = addPaginationData({ totalWidth, totalHeight }, config);
    if (pages > 1) {
      add({
        id: `map${suffix}/paginated`,
        kind: "map",
        route: "map",
        query: { paginated: "true", ...query },
        mode: "paginated",
        basename: `map${suffix}-paginated`,
        variation,
      });
    }
  }

  return docs;
};
