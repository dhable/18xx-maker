// The options of an export, from the layers they can be set in. Lowest to
// highest:
//   1. the built in defaults (and the defaults of the caller, see below)
//   2. the `exports` field of the game file
//   3. what the user chose: flags of maker export, the choices in the export
//      options panel
// The CLI and the app both resolve with this, so they agree. Every export is
// a pdf of the map.
// Plain JS: no Node APIs, no DOM.

// What an export does when nothing says otherwise. Not set: variation (every
// one).
export const DEFAULTS = {};

// The valid options of a layer, in the shape of the `exports` field:
//   { variation }
// What is left out, undefined or not valid is not in the result. The schema
// of the game rejects invalid options of a game file; a game that the app
// loaded was not checked, so its mistakes are skipped here instead of failing
// an export.
export const cleanOptions = (layer) => {
  const given = layer && typeof layer === "object" ? layer : {};
  const out = {};
  // null is a choice of every variation, that wins over the variation of a
  // game (resolveExportOptions turns it back into no variation)
  if (given.variation === null) out.variation = null;
  else if (Number.isInteger(given.variation) && given.variation >= 0) {
    out.variation = given.variation;
  }
  return out;
};

// The options of an export:
//   game      the `exports` field of the game file
//   user      what the user chose, same shape (a `variation` of null is
//             every variation, also when the game has one)
//   defaults  the defaults of the caller, on top of DEFAULTS
// Returns every option that is set: { variation }
export const resolveExportOptions = ({ game, user, defaults } = {}) => {
  const options = [defaults, game, user]
    .map(cleanOptions)
    .reduce((low, high) => ({ ...low, ...high }), { ...DEFAULTS });
  if (options.variation === null) delete options.variation;
  return options;
};
