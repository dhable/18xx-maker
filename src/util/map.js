import {
  assoc,
  chain,
  compose,
  concat,
  curry,
  filter,
  find,
  indexOf,
  map,
  max,
  min,
  nth,
  prop,
  reduce,
  reject,
  splitEvery,
} from "ramda";

export const HEX_RATIO = 0.57735;
export const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Get amount of space needed for coordinates
export const getCoordSpace = (coords) => {
  switch (coords) {
    case "outside":
      return 100;
    case "edge":
      return 50;
    default:
      return 0;
  }
};

// How much should we offset map positioning based on our coordinate choice?
export const getCoordOffset = (coords) => {
  switch (coords) {
    case "outside":
      return 50;
    case "edge":
      return 25;
    default:
      return 0;
  }
};

// Convert a number to it's alpha coordinate
export const toAlpha = (num) => {
  if (num <= 0) {
    return "";
  } else if (num <= alpha.length) {
    return nth(num - 1, alpha);
  } else {
    let remainder = num % alpha.length;
    if (remainder === 0) {
      remainder = alpha.length;
    }
    let quotient = Math.floor((num - 1) / alpha.length);
    return `${toAlpha(quotient)}${toAlpha(remainder)}`;
  }
};

// Convert an alpha coordinate to a number
export const alphaToInt = compose(
  reduce((total, c) => {
    return total * alpha.length + (indexOf(c, alpha) + 1);
  }, 0),
  splitEvery(1),
);

// Regexp to find coordinates
export const coordsRegExp = /([a-z]+)([0-9]+)/i;

export const toCoords = (str) => {
  if (Array.isArray(str)) {
    return str;
  }

  let match = coordsRegExp.exec(str);
  if (match) {
    let y = alphaToInt(match[1]);
    let x = parseInt(match[2], 10);
    return [x, y];
  } else {
    return null;
  }
};

export const maxMapX = compose(
  reduce(max, 1), // Find the max
  map(nth(0)), // Grab the X coordinate
  map(toCoords), // Convert to coordinate arrays
  chain(prop("hexes")), // Grab all hexes
);

export const maxMapY = compose(
  reduce(max, 1), // Find the max
  map(nth(1)), // Grab the Y coordinate
  map(toCoords), // Convert to coordinate arrays
  chain(prop("hexes")), // Grab all hexes
);

export const getTotalWidth = (maxX, hexWidth, extraWidth, coordSpace) =>
  ((extraWidth || 0) * hexWidth) / 150.0 +
  coordSpace +
  0.5 * hexWidth * (maxX + 1);

export const getTotalHeight = (maxY, hexWidth, extraHeight, coordSpace) =>
  ((extraHeight || 0) * hexWidth) / 150.0 +
  coordSpace +
  (1.5 * (maxY - 1) * (HEX_RATIO * hexWidth) + 2 * (HEX_RATIO * hexWidth));

const hexesToCoords = compose(map(toCoords), chain(prop("hexes")));

// shift: how far the hexes moved up, as the top edge of the map is trimmed. The
// labels move with them but stay in the margin.
const topCoord = curry((hexes, hexWidth, shift, x) => {
  let coords = hexesToCoords(hexes);
  let filtered = filter((c) => c[0] === x, coords);
  let minHex = reduce((m, x) => min(m, nth(1, x)), 1000, filtered);

  let allHexesNext = filter((c) => c[0] === x - 1 || c[0] === x + 1, coords);
  let minHexNext = reduce((m, x) => min(m, nth(1, x)), 1000, allHexesNext);

  let extra = 0;
  if (minHex - minHexNext > 0) {
    extra =
      (minHex - minHexNext - 1) * 1.5 * hexWidth * HEX_RATIO +
      hexWidth * HEX_RATIO;
  }

  let base = x % 2 === 0 ? 10 : 8;
  let y = base + 1.5 * hexWidth * HEX_RATIO * (minHex - 1) - extra - shift;
  return shift === 0 ? y : Math.max(y, base);
});

// shift: how far the hexes moved up. limit: the bottom of the page when the map
// is trimmed (at the top or the bottom), so a label stays on the page.
const bottomCoord = curry((hexes, hexWidth, shift, limit, x) => {
  let coords = hexesToCoords(hexes);
  let filtered = filter((c) => c[0] === x, coords);
  let maxHex = reduce((m, x) => max(m, nth(1, x)), 1, filtered);

  let allHexesNext = filter((c) => c[0] === x - 1 || c[0] === x + 1, coords);
  let maxHexNext = reduce((m, x) => max(m, nth(1, x)), 1, allHexesNext);

  let extra = 0;
  if (maxHexNext - maxHex > 0) {
    extra =
      (maxHexNext - maxHex - 1) * 1.5 * hexWidth * HEX_RATIO +
      hexWidth * HEX_RATIO;
  }

  let y =
    (x % 2 === 0 ? -48 : -46) +
    1.5 * hexWidth * HEX_RATIO * (maxHex + 1) +
    extra -
    shift;
  return limit === undefined ? y : Math.min(y, limit - 10);
});

const leftCoord = curry((hexes, hexWidth, shift, y) => {
  let filtered = filter((c) => c[1] === y, hexesToCoords(hexes));
  let maxHex = reduce((m, x) => min(m, nth(0, x)), 1000, filtered);
  const x = 10 + hexWidth * 0.5 * (maxHex - 1) - shift;
  return shift === 0 ? x : Math.max(x, 10);
});

const rightCoord = curry((hexes, hexWidth, shift, limit, y) => {
  let filtered = filter((c) => c[1] === y, hexesToCoords(hexes));
  let maxHex = reduce((m, x) => max(m, nth(0, x)), 1, filtered);
  const x = 40 + hexWidth * 0.5 * (maxHex + 1) - shift;
  return limit === undefined ? x : Math.min(x, limit - 10);
});

// The map of a variation (the map, or one of a list of maps)
const variationMap = (game, variation) =>
  Array.isArray(game.map) ? game.map[variation || 0] : game.map;

// The hexes of a map: a map that copies another one has the hexes of that one
// first (without the removed coordinates), its own hexes after them
export const getMapHexes = (game, variation) => {
  variation = variation || 0;
  const gameMap = variationMap(game, variation);

  if (!gameMap) {
    return [];
  }

  let hexes = map(assoc("variation", variation), gameMap.hexes || []);
  if (gameMap.copy !== undefined) {
    const copied = map(
      (hex) =>
        assoc(
          "hexes",
          reject((coord) => (gameMap.remove || []).includes(coord), hex.hexes),
          hex,
        ),
      map(
        assoc("variation", gameMap.copy),
        game.map[gameMap.copy]?.hexes || [],
      ),
    );
    hexes = concat(copied, hexes);
  }

  return hexes;
};

export const getMapHex = (game, hex, variation) => {
  let hexes = getMapHexes(game, variation);

  return find((h) => h.hexes.includes(hex), hexes);
};

// The hexside lines of a map, with those of the map it copies first
export const getMapHexsides = (game, variation) => {
  const gameMap = variationMap(game, variation);
  if (!gameMap) return [];
  const own = gameMap.hexsides || [];
  return gameMap.copy !== undefined
    ? concat(game.map[gameMap.copy]?.hexsides || [], own)
    : own;
};

// The space the frame takes around the hexes, as parts of the hex width: the
// paper edge to the rule, the band of the title on the left (inside the rule)
// and the padding between the rule and the hexes on the other sides
export const FRAME = { sheet: 0.15, title: 0.45, pad: 0.25 };

// A map has a frame unless it is turned off. A copied map keeps the setting
// of the map it copies.
const hasFrame = (game, gameMap) => {
  const frame =
    gameMap.frame ??
    (gameMap.copy !== undefined ? game.map[gameMap.copy]?.frame : undefined);
  return frame !== false;
};

const NO_HALVES = [];

// Hexes are flat-top: the letters of a coordinate are the columns across the
// page and the numbers the rows down it, A1 B2 A3 (a column has every other
// number).
export const getMapData = (game, coords, hexWidth, variation) => {
  variation = variation || 0;

  let scale = hexWidth / 150.0;

  // Get the relevant map
  let gameMap = variationMap(game, variation);

  // If the game is map-less, just return an empty object
  if (!gameMap) {
    return {};
  }

  let coordSpace = getCoordSpace(coords);
  let coordOffset = getCoordOffset(coords);

  // Get some constants;
  let edge = hexWidth * HEX_RATIO;
  let halfHexWidth = 0.5 * hexWidth;

  // A copied map keeps the trimmed edges of the map it copies, any of them can
  // be set again (to false to put the half back)
  const trimmed = {
    ...(gameMap.copy !== undefined ? game.map[gameMap.copy]?.trim : {}),
    ...gameMap.trim,
  };
  const trim = {
    top: !!trimmed.top,
    bottom: !!trimmed.bottom,
    left: !!trimmed.left,
    right: !!trimmed.right,
  };

  const frame = hasFrame(game, gameMap);
  const frameSpace = frame
    ? {
        left: (FRAME.sheet + FRAME.title) * hexWidth,
        right: (FRAME.sheet + FRAME.pad) * hexWidth,
        top: (FRAME.sheet + FRAME.pad) * hexWidth,
        bottom: (FRAME.sheet + FRAME.pad) * hexWidth,
      }
    : { left: 0, right: 0, top: 0, bottom: 0 };

  const hexes = getMapHexes(game, variation);
  const hexsides = getMapHexsides(game, variation);

  // [x, y] is [number, letter]: the letter is the column, the number the row
  const coordsOfHexes = hexesToCoords(hexes);
  const minRow = reduce(min, Infinity, map(nth(0), coordsOfHexes));
  const minCol = reduce(min, Infinity, map(nth(1), coordsOfHexes));
  const maxRow = maxMapX(hexes);
  const maxCol = maxMapY(hexes);

  // Trimming the top or left moves the hexes, any edge makes the map smaller
  // (up to the center of the first row or column of hexes)
  const trimTop = trim.top ? minRow * halfHexWidth : 0;
  const trimLeft = trim.left ? (minCol - 1) * 1.5 * edge + edge : 0;
  const trimWidth = trimLeft + (trim.right ? edge : 0);
  const trimHeight = trimTop + (trim.bottom ? halfHexWidth : 0);

  // How far the hexes move from where the coordinates alone put them: up and
  // left by the trim, down and right by the frame
  const shiftX = trimLeft - frameSpace.left;
  const shiftY = trimTop - frameSpace.top;

  const hexX = (x, y) => (y - 1) * 1.5 * edge + edge + coordOffset - shiftX;
  const hexY = (x) => x * halfHexWidth + coordOffset - shiftY;

  const totalWidth =
    getTotalHeight(maxCol, hexWidth, game.info.extraTotalWidth, coordSpace) +
    frameSpace.left +
    frameSpace.right -
    trimWidth;
  const totalHeight =
    getTotalWidth(maxRow, hexWidth, game.info.extraTotalHeight, coordSpace) +
    frameSpace.top +
    frameSpace.bottom -
    trimHeight;
  let printWidth = `${Math.ceil(51.5 + totalWidth) / 100.0}in`;
  let printHeight = `${Math.ceil(51.5 + totalHeight) / 100.0}in`;
  let humanWidth = `${Math.ceil((50 + totalWidth) / 100.0)}in`;
  let humanHeight = `${Math.ceil((50 + totalHeight) / 100.0)}in`;

  let a1Valid = true;
  let expCoord = toCoords(hexes[0]?.hexes?.[0] ?? "A1") ?? [1, 1];
  if (expCoord[0] % 2 === 0) {
    if (expCoord[1] % 2 !== 0) {
      a1Valid = false;
    }
  } else {
    if (expCoord[1] % 2 === 0) {
      a1Valid = false;
    }
  }

  // The halves of the hex at [x, y] that the trimmed edges leave, as page
  // directions: the outermost row or column is cut through its centers
  const trimHalves = (x, y) => {
    const halves = [
      trim.top && x === minRow && "bottom",
      trim.bottom && x === maxRow && "top",
      trim.left && y === minCol && "right",
      trim.right && y === maxCol && "left",
    ].filter(Boolean);
    return halves.length > 0 ? halves : NO_HALVES;
  };

  // The paper of the frame: the whole page but the band of the coordinates
  // outside it
  const sheetInset = coords === "outside" ? coordOffset : 0;
  const sheet = {
    x: sheetInset,
    y: sheetInset,
    width: totalWidth - 2 * sheetInset,
    height: totalHeight - 2 * sheetInset,
  };
  const rule = FRAME.sheet * hexWidth;

  return {
    // Hexes are flat-top: the letters run across the page (the coordinate
    // labels of the page edges use this)
    horizontal: true,

    // Which halves of the hex at the coordinates stay, by the trimmed edges
    trimHalves,

    // Hex width flat to flat
    hexWidth,
    halfHexWidth,
    edge,
    scale,
    a1Valid,

    // The title of the map: a string, false for none, or undefined for the
    // title of the game
    title: gameMap.title,

    // The frame: the paper, and the rule inside its edge
    frame,
    sheet,
    inner: {
      x: sheet.x + rule,
      y: sheet.y + rule,
      width: sheet.width - 2 * rule,
      height: sheet.height - 2 * rule,
    },
    titleX: sheet.x + rule + (FRAME.title * hexWidth) / 2,
    background: gameMap.background,

    // Coords choice: "edge" or "outside"
    coords,

    // Which axis to put the letters and numbers on:
    //   "reversed" flips normal behavior.
    //   "lettersHorizontal" == "numbersVertical"
    //   "lettersVertical" == "numbersHorizontal"
    mapCoordinates: game.info.mapCoordinates,

    // How much space and offset to use due to coordinate choice
    coordSpace,
    coordOffset,

    // Biggest coords: columns across, rows down
    maxX: maxCol,
    maxY: maxRow,

    // Total height and width in svg units
    totalWidth,
    totalHeight,

    // Print height and width in CSS units
    printWidth,
    printHeight,

    // Human readable width and height
    humanWidth,
    humanHeight,

    // The center of the hex at [x, y] on the page
    hexX,
    hexY,

    // Where to place coordinates
    topCoord: leftCoord(hexes, hexWidth, shiftY),
    leftCoord: topCoord(hexes, hexWidth, shiftX),
    bottomCoord: rightCoord(
      hexes,
      hexWidth,
      shiftY,
      trimHeight > 0 ? totalHeight : undefined,
    ),
    rightCoord: bottomCoord(
      hexes,
      hexWidth,
      shiftX,
      trimWidth > 0 ? totalWidth : undefined,
    ),

    // How far the hexes moved by trimming the top and the left of the page
    trimShift: { x: trimLeft, y: trimTop },

    // The resolved map variation
    map: gameMap,

    // The hexes and the hexside lines
    hexes,
    hexsides,
  };
};
