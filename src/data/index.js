import { binary, compose, flip, pickBy, replace, startsWith } from "ramda";

import { mapKeys } from "@/util";

export const getID = replace(/^\.\/[^/]+\/([^.]+)\.[a-z]+$/, "$1");

// Games
export { default as games } from "@/data/games/index.js";

// Themes
const themeFiles = import.meta.glob("./themes/**/*.json", {
  eager: true,
  import: "default",
});
export const themes = mapKeys(getID, themeFiles);
const filterThemes = (type, themes) =>
  compose(
    mapKeys(replace(`${type}/`, "")),
    pickBy(flip(binary(startsWith(type)))),
  )(themes);
export const mapThemes = filterThemes("maps", themes);
