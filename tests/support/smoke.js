import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import games from "@/data/games";

import { allowConsole } from "@tests/support/console.js";
import { gameSlugs, renderApp } from "@tests/support/helpers.jsx";

const always = () => true;

// Every game page. path is relative to /games/:slug/. A page the game has
// data for renders its own testid (game-<slug><suffix>). Pages whose game
// lacks the data redirect to the game's info page (unless redirects is false).
const page = (id, suffix, has = always, extra = {}) => ({
  has,
  id,
  path: () => id,
  redirects: true,
  suffix,
  ...extra,
});

export const parts = [
  page("info", "", always, { path: () => "" }),
  page("map", "-map", (g) => !!g.map),
  page("map?paginated=true", "-map-paginated", (g) => !!g.map),
];

// Pages that are not print pages, so not in the snapshots
export const single = [
  page("problems", "-problems", always, { redirects: false }),
  page("changes", "-changes", always, { redirects: false }),
  page("history", "-history", always, { redirects: false }),
];

export const groups = { parts, single };

export const findGame = (slug) =>
  Object.values(games).find((g) => g.meta.slug === slug);

// Console output that is known and expected, by game slug and page id. These
// are real data bugs. The test fails if the output stops, so fix the data
// and remove the entry.
// TODO: map hexes defined twice (duplicate React key) in 1871BC, 18NC and
// 18TraXX2020 (D26, E23, J8, F4)
const sameKey = (key) => new RegExp(`same key[\\s\\S]*\\b${key}\\b`);
const mapKeys = {
  "1871BC": ["F10"],
  "18NC": ["C14"],
  "18TraXX2020": ["D26", "E23", "J8", "F4"],
};
const knownConsole = {
  ...Object.fromEntries(
    Object.entries(mapKeys).map(([slug, keys]) => {
      const patterns = keys.map(sameKey);
      return [
        slug,
        {
          info: patterns,
          map: patterns,
          "map?paginated=true": patterns,
        },
      ];
    }),
  ),
};

const shardOf = (shard, count) =>
  gameSlugs.filter((_, index) => index % count === shard);

// Defines a describe per game with a test per page the game has data for.
// Shard the games over several files to run them in parallel.
export const gamePages = (group, shard = 0, count = 1) => {
  describe.each(shardOf(shard, count))(`%s ${group} pages`, (slug) => {
    const game = findGame(slug);

    groups[group]
      .filter((entry) => entry.has(game))
      .forEach((entry) => {
        it(`${entry.id} can load and display`, async () => {
          knownConsole[slug]?.[entry.id]?.forEach(allowConsole);
          renderApp(`/games/${slug}/${entry.path(game)}`);
          expect(
            await screen.findByTestId(`game-${slug}${entry.suffix}`),
          ).toBeInTheDocument();
        });
      });
  });
};

// A game lacking the data for a page, for testing the redirect
export const lackingGame = (entry) =>
  gameSlugs.map(findGame).find((game) => !entry.has(game));

// The app page is electron only, everyone else goes home
export const routes = [
  ["/", "home"],
  ["/games", "games"],
  ["/app", "home"],
  ["/settings", "settings"],
];

export const docs = Object.keys(
  import.meta.glob("../../src/docs/**/*.en.md", { eager: false }),
).map((file) => file.replace("../../src/docs/", "").replace(/\.en\.md$/, ""));

export const docsUrl = (doc) => (doc === "index" ? "/docs" : `/docs/${doc}`);

// Every URL the smoke tests visit
export const visitedUrls = () => [
  ...routes.map(([url]) => url),
  ...docs.map(docsUrl),
  ...gameSlugs.flatMap((slug) => {
    const game = findGame(slug);
    return Object.values(groups).flatMap((entries) =>
      entries
        .filter((entry) => entry.has(game))
        .map((entry) => `/games/${slug}/${entry.path(game)}`),
    );
  }),
];
