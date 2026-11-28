// Transient interface state. Never persisted: it starts closed on every load.
export const SET_EXPORT_MENU_OPEN = "SET_EXPORT_MENU_OPEN";
export const SET_EXPORT_SHEET_OPEN = "SET_EXPORT_SHEET_OPEN";
export const SET_LOADING_GAME = "SET_LOADING_GAME";
export const CLEAR_LOADING_GAME = "CLEAR_LOADING_GAME";

// loadingGame is { name, id } while a dropped game is being stored and read
// (id tells one drop from the next), null otherwise.
export const UI_DEFAULT = {
  loadingGame: null,
  exportMenuOpen: false,
  exportSheetOpen: false,
};

export const createSetExportMenuOpen = (open) => ({
  type: SET_EXPORT_MENU_OPEN,
  open,
});

export const createSetExportSheetOpen = (open) => ({
  type: SET_EXPORT_SHEET_OPEN,
  open,
});

export const createSetLoadingGame = (name, id) => ({
  type: SET_LOADING_GAME,
  name,
  id,
});

// Only clears the drop it was made for: a later drop keeps its own state
export const createClearLoadingGame = (id) => ({
  type: CLEAR_LOADING_GAME,
  id,
});

export const uiReducer = (state = UI_DEFAULT, action) => {
  switch (action.type) {
    case SET_EXPORT_MENU_OPEN:
      return { ...state, exportMenuOpen: !!action.open };
    case SET_EXPORT_SHEET_OPEN:
      return { ...state, exportSheetOpen: !!action.open };
    case SET_LOADING_GAME:
      return { ...state, loadingGame: { name: action.name, id: action.id } };
    case CLEAR_LOADING_GAME:
      return state.loadingGame?.id === action.id
        ? { ...state, loadingGame: null }
        : state;
    default:
      return state;
  }
};
