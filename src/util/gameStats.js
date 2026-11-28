import { getMapHexes, maxMapX, maxMapY } from "@/util/map";

// Counts shown on the game info page: map variations and size, and the
// cities and towns of the map
const gameStats = (game) => {
  const variations = game.map
    ? Array.isArray(game.map)
      ? game.map.length
      : 1
    : 0;

  const sizes = [];
  let mapHexes = 0;
  let largest = 0;
  for (let v = 0; v < variations; v++) {
    const hexes = getMapHexes(game, v);
    const count = hexes.reduce((n, hex) => n + hex.hexes.length, 0);
    // Flat-top hexes: the letters are the columns across, the numbers the
    // rows down
    sizes.push(
      count ? { width: maxMapY(hexes), height: maxMapX(hexes) } : null,
    );
    if (count > mapHexes || v === 0) {
      mapHexes = count;
      largest = v;
    }
  }

  // The places of the largest variation
  const places = { cities: 0, towns: 0 };
  if (variations) {
    getMapHexes(game, largest).forEach((hex) => {
      const count = (hex.hexes || []).length;
      if (hex.city && typeof hex.city === "object") places.cities += count;
      else if (hex.town === true) places.towns += count;
    });
  }

  return {
    places,
    map: { variations, hexes: mapHexes, sizes: sizes.filter(Boolean) },
  };
};

export default gameStats;
