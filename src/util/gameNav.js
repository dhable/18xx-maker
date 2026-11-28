import { find } from "ramda";

// The print pages of a game: the map is the only one
export const gameNav = [
  {
    key: "1",
    section: "map",
    pagination: true,
    disabled: (game) => !game.map,
  },
];

// The first section a game has the data for, the map when it has none
export const firstSection = (game) =>
  find((item) => !item.disabled?.(game), gameNav)?.section ?? "map";
