import { dissoc } from "ramda";

export const SET_SETTINGS = "SET_SETTINGS";

export const SET_SIDEBAR_OPEN = "SET_SIDEBAR_OPEN";
export const SET_OPEN_EXPORT_FOLDER = "SET_OPEN_EXPORT_FOLDER";

export const createSetSettings = (settings) => ({
  type: SET_SETTINGS,
  settings,
});

export const createSetSidebarOpen = (open) => ({
  type: SET_SIDEBAR_OPEN,
  open,
});

export const createSetOpenExportFolder = (open) => ({
  type: SET_OPEN_EXPORT_FOLDER,
  open,
});

export const settingsReducer = (state = {}, action) => {
  switch (action.type) {
    case SET_SETTINGS:
      return action.settings;
    case SET_SIDEBAR_OPEN:
      return { ...state, sidebarOpen: action.open };
    case SET_OPEN_EXPORT_FOLDER: {
      // Off is the default, so only true is stored
      return action.open === true
        ? { ...state, openExportFolder: true }
        : dissoc("openExportFolder", state);
    }
    default:
      return state;
  }
};
