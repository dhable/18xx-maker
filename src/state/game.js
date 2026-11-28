import { getI18n } from "react-i18next";

import { equals, omit } from "ramda";

import { games } from "@/data";
import { createAlert } from "@/state/alerts";
import { hydrateAssets } from "@/state/assets";
import { loadSummaries } from "@/state/summaries";
import { parseSlug } from "@/util";
import capability from "@/util/capability";
import { BUNDLED, ELECTRON, getGameSummary } from "@/util/loading.js";
import { getRenderInput } from "@/util/renderInput";
import * as idb from "@/util/storage/idb";
import * as opfs from "@/util/storage/opfs";

export const SET_GAME = "SET_GAME";
export const DELETE_GAME = "DELETE_GAME";
export const createSetGame = (game) => ({ type: SET_GAME, game });

export const createDeleteGame = (slug) => {
  const { type, id } = parseSlug(slug);

  return {
    type: DELETE_GAME,
    meta: { id, slug, type },
  };
};

export const refreshGame = () => (dispatch, getState) => {
  const { loadedGame } = getState();

  if (loadedGame && loadedGame.type === "system") {
    return idb
      .loadGame(loadedGame.id)
      .then((game) => {
        dispatch(createSetGame(game));
        dispatch(
          createAlert(
            "Game Refreshed",
            `${loadedGame.id} refreshed from file system`,
            "success",
          ),
        );
        return game;
      })
      .catch((e) => {
        dispatch(createAlert(e.name, e.message, "error"));
        throw e;
      });
  }
};

// A quiet load restores the game of the last session in the background: no
// alerts, and it never replaces a game that was opened in the meantime.
export const loadGame =
  (slug, quiet = false) =>
  (dispatch, getState) => {
    const { type, id } = parseSlug(slug);

    const render = getRenderInput();

    return new Promise((resolve, reject) => {
      // The game of render mode is the one that was given, never loaded
      if (render && slug === render.game.meta.slug) {
        return resolve(render.game);
      }

      if (type === BUNDLED) {
        if (!games[id]) {
          return reject(new Error(`Bundled game ${id} not found`));
        }

        return resolve(games[id]);
      }

      if (type === idb.TYPE) {
        if (!capability.system) {
          return reject(
            new Error(
              "Your browser doesn't support loading games from your file system",
            ),
          );
        }

        return resolve(idb.loadGame(id));
      }

      if (type === opfs.TYPE) {
        if (!capability.internal) {
          return reject(
            new Error(
              "Your browser doesn't support loading games from the private internal file system",
            ),
          );
        }

        return resolve(opfs.loadGame(id));
      }

      if (type === ELECTRON) {
        if (!capability.electron) {
          return reject(
            new Error(
              "Your browser doesn't support loading games from the file system",
            ),
          );
        }

        return resolve(
          window.api.loadGame(id).catch((e) => {
            // The main process says what went wrong, the text is the page's
            throw LOAD_ERRORS[e.code] ? new Error(t(LOAD_ERRORS[e.code])) : e;
          }),
        );
      }
      return reject(new Error(`Unknown game type ${type}`));
    })
      .then(async (game) => {
        // The images of the game come with it (render mode has them already)
        const hydrate = async () => {
          if (render && slug === render.game.meta.slug) return;
          await hydrateAssets(dispatch, getState, game.meta);
        };

        if (quiet) {
          if (!getState().game) {
            await hydrate();
            // A game may have been opened while the images were read
            if (!getState().game) dispatch(createSetGame(game));
          }
          return game;
        }

        await hydrate();
        const typeLabel = type[0].toUpperCase() + type.slice(1);
        dispatch(createSetGame(game));
        dispatch(
          createAlert(
            "Game Loaded",
            `${typeLabel} game ${game.info.title} loaded`,
            "success",
          ),
        );
        return game;
      })
      .catch((e) => {
        if (!quiet) dispatch(createAlert(e.name, e.message, "error"));
        throw e;
      });
  };

export const deleteGame = (slug, title) => (dispatch) => {
  const { type, id } = parseSlug(slug);

  return new Promise((resolve, reject) => {
    if (type === BUNDLED) {
      return reject(new Error(`Cannot forget bundled game: ${title}`));
    }

    if (type === idb.TYPE) {
      if (!capability.system) {
        return reject(
          new Error(
            "Your browser doesn't support deleting games from your file system",
          ),
        );
      }

      return resolve(idb.deleteGame(id));
    }

    if (type === opfs.TYPE) {
      if (!capability.internal) {
        return reject(
          new Error(
            "Your browser doesn't support deleting games from the private internal file system",
          ),
        );
      }

      return resolve(opfs.deleteGame(id));
    }

    if (type === ELECTRON) {
      if (!capability.electron) {
        return reject(
          new Error(
            "Your browser doesn't support deleting games from the file system",
          ),
        );
      }

      return resolve(window.api.deleteGame(id));
    }

    return reject(new Error(`Unknown game type ${type}`));
  })
    .then(() => {
      const typeLabel = type[0].toUpperCase() + type.slice(1);
      dispatch(createDeleteGame(slug));
      // A list read that began before the delete finished can still land
      // and bring the game back, so read the store again
      Promise.resolve(dispatch(loadSummaries())).catch(() => undefined);
      dispatch(
        createAlert(
          "Game Forgotten",
          `${typeLabel} game ${title} forgotten`,
          "success",
        ),
      );
      return slug;
    })
    .catch((e) => {
      dispatch(createAlert(e.name, e.message, "error"));
      throw e;
    });
};

// Games are the same file when they only differ in their meta
export const sameFile = (a, b) => equals(omit(["meta"], a), omit(["meta"], b));

const t = (key, vars) => getI18n().t(key, vars);

// What the app's main process says went wrong loading a game file
const LOAD_ERRORS = {
  missing: "alerts.gameMissing",
  invalid: "alerts.gameInvalid",
  unreadable: "alerts.gameUnreadable",
};

// A file that came from outside the app (the Electron file watcher): a game
// the same as the one that is open changes nothing
export const receiveGame = (game) => (dispatch, getState) => {
  const { game: open } = getState();
  if (open?.meta.slug === game.meta.slug && sameFile(game, open)) return;

  dispatch(createSetGame(game));
  dispatch(
    createAlert(
      t("alerts.gameLoaded"),
      t("alerts.gameLoadedMessage", { title: game.info.title }),
      "success",
    ),
  );
};

export const gameReducer = (state = undefined, action) => {
  switch (action.type) {
    case SET_GAME:
      return action.game ? { ...action.game } : undefined;
    case DELETE_GAME:
      if (state && state.meta.slug === action.meta.slug) {
        return undefined;
      }
      return state;
    default:
      return state;
  }
};

export const loadedGameReducer = (state = undefined, action) => {
  if (action.type === SET_GAME) {
    if (!action.game) {
      return undefined;
    }

    return getGameSummary(action.game);
  }

  if (action.type === DELETE_GAME) {
    if (state && state.slug === action.meta.slug) {
      return undefined;
    }
  }

  return state;
};
