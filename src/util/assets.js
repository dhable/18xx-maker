// The custom images of a game, as a map that is safe to keep (the name rules
// are in util/assetNames, a module with no imports that Electron main and the
// CLI can import as plain Node; this one is renderer code):
//
//   sanitizeAssets(assets)   a map that is safe to keep (names, sizes and
//                            SVG documents checked, bad entries and unknown
//                            kinds dropped), used where a map comes in: the
//                            folder loader, IndexedDB, render input
//   useAssets()              (hooks/assets) the assets of the game on screen
//
// The Age of Steam map draws no custom image yet: the images are loaded,
// stored and checked, but no hex uses them.
import {
  KINDS,
  MAX_FILES,
  MAX_TOTAL_BYTES,
  assetBytes,
  emptyAssets,
  isValidName,
  maxBytes,
  sameName,
} from "@/util/assetNames";
import { sanitizeSvg } from "@/util/svgSanitize";

export {
  CUSTOM_PREFIX,
  KINDS,
  customId,
  customName,
  isCustomId,
} from "@/util/assetNames";

const validEntry = (kind, name, value) => {
  if (!isValidName(name) || typeof value !== "string") return false;
  return assetBytes(kind, value) <= maxBytes(kind) && !!sanitizeSvg(value);
};

export const sanitizeAssets = (assets) => {
  const clean = emptyAssets();
  let count = 0;
  let bytes = 0;
  for (const kind of KINDS) {
    const map = assets?.[kind];
    if (!map || typeof map !== "object") continue;
    for (const name of Object.keys(map).sort()) {
      const value = map[name];
      if (
        !validEntry(kind, name, value) ||
        Object.keys(clean[kind]).some((existing) => sameName(existing, name))
      ) {
        continue;
      }
      const size = assetBytes(kind, value);
      if (count + 1 > MAX_FILES || bytes + size > MAX_TOTAL_BYTES) continue;
      clean[kind][name] = value;
      count += 1;
      bytes += size;
    }
  }
  return clean;
};
