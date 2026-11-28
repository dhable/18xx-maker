import { identity, keys, sortBy } from "ramda";

import { mapThemes } from "@/data";

// Color names the map accepts: the colors of the map theme (terrain, goods,
// paper)
export const mapColors = sortBy(identity, keys(mapThemes.aos.colors));

// A select of color names, with the empty option for "not set"
export const colorSelect = (options = mapColors) => ({
  control: { type: "select" },
  options: ["", ...options],
});
