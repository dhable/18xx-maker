import { getMapHexes, maxMapX, maxMapY } from "@/util/map";

const addGauges = (counts, track, count) => {
  const gauges = new Set((track || []).map((t) => t.gauge || "normal"));
  gauges.forEach((gauge) => {
    counts[gauge] = (counts[gauge] || 0) + count;
  });
};

// Counts shown on the game info page: map variations and size, and the track
// gauges of the map
const gameStats = (game) => {
  const gauges = {};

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
    sizes.push(
      count ? { width: maxMapX(hexes), height: maxMapY(hexes) } : null,
    );
    if (count > mapHexes || v === 0) {
      mapHexes = count;
      largest = v;
    }
  }
  // Gauges count the hexes of the largest variation once
  if (variations) {
    getMapHexes(game, largest).forEach((hex) =>
      addGauges(gauges, hex.track, hex.hexes.length),
    );
  }

  return {
    gauges: Object.keys(gauges).some((g) => g !== "normal")
      ? Object.entries(gauges).map(([gauge, count]) => ({ gauge, count }))
      : [],
    map: { variations, hexes: mapHexes, sizes: sizes.filter(Boolean) },
  };
};

export default gameStats;
