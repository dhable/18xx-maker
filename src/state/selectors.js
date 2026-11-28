import { createSelector, lruMemoize } from "@reduxjs/toolkit";

import { games } from "@/data";
import { resolveConfig } from "@/util/resolveConfig";

// Selectors take the state plus whatever they need from the route as plain
// arguments: they never read the router.

export const selectStoredConfig = (state) => state.config;

// The custom images of the game on screen (util/assets), if it has any
export const selectAssets = (state) => state.assets?.[state.game?.meta?.slug];

// Settings are all optional: no theme means the system one, no sidebarOpen
// means open and no openExportFolder means off
export const selectTheme = (state) => state.settings?.theme;
export const selectSidebarOpen = (state) => state.settings?.sidebarOpen;

// Off unless the setting is exactly true (the app shows exports in the folder)
export const selectOpenExportFolder = (state) =>
  state.settings?.openExportFolder === true;

export const selectExportMenuOpen = (state) => !!state.ui?.exportMenuOpen;
export const selectExportSheetOpen = (state) => !!state.ui?.exportSheetOpen;
export const selectLoadingGame = (state) => state.ui?.loadingGame ?? null;

// The redux game, whatever the route
export const selectGameState = (state) => state.game;

// The game when the URL slug names it, otherwise undefined. A previously
// loaded game must not render under another game's URL.
export const selectGameForSlug = (state, slug) => {
  const game = state.game;
  return slug && game?.meta.slug === slug ? game : undefined;
};

// The game for the current page: the redux game on game pages (inGames) and
// the bundled 18Test everywhere else on the site.
export const selectGame = (state, inGames) =>
  inGames ? state.game : games["18Test"];

// Builds the memoized selector of the resolved config: (state, search, game)
// returns { config, searchConfig, gameConfig }. Identical inputs (stored
// config, search string and game config) return the identical object.
export const createConfigSelector = (defaults, user, render = false) =>
  createSelector(
    [
      selectStoredConfig,
      (_state, search) => search,
      (_state, _s, game) => game?.config,
    ],
    (stored, search, gameConfig) =>
      resolveConfig({ defaults, user, stored, search, gameConfig, render }),
    // Searches are free text: keep a few results rather than one per string
    {
      memoize: lruMemoize,
      memoizeOptions: { maxSize: 10 },
      argsMemoize: lruMemoize,
      argsMemoizeOptions: { maxSize: 10 },
    },
  );
