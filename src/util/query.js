import { useCallback, useMemo } from "react";

import { equals, map, split } from "ramda";

import { useLocation, useNavigate } from "@/router";

// The search string of params with commas as they are: a comma is legal in a
// query and keeps links readable
export const searchString = (params) => params.toString().replace(/%2C/gi, ",");

export const useRangeParam = (key, initial) => {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  let searchValue = [...initial];
  if (searchParams.has(key)) {
    searchValue = map(parseInt, split("_", searchParams.get(key)));
  }

  const setValue = useCallback(
    (state) => {
      if (equals(state, initial)) {
        searchParams.delete(key);
      } else {
        searchParams.set(key, `${state[0]}_${state[1]}`);
      }

      navigate({ search: searchString(searchParams) });
    },
    [key, initial, navigate, searchParams],
  );

  return [searchValue, setValue];
};

export const useIntParam = (key, initial) => {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const stringValue = searchParams.get(key) || `${initial}`;
  const value = parseInt(stringValue);

  const setValue = useCallback(
    (num = 0) => {
      if (!num || num === initial) {
        searchParams.delete(key);
      } else {
        searchParams.set(key, num.toString());
      }

      navigate({ search: searchString(searchParams) });
    },
    [initial, key, navigate, searchParams],
  );

  return [value, setValue];
};

export const useBooleanParam = (key) => {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const value = searchParams.has(key);

  const toggle = useCallback(() => {
    if (value) {
      searchParams.delete(key);
    } else {
      searchParams.set(key, true);
    }

    navigate({ search: searchString(searchParams) });
  }, [value, key, navigate, searchParams]);

  return [value, toggle];
};

export const useStringParam = (key, initial) => {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  let value = initial;
  if (searchParams.has(key)) {
    try {
      value = decodeURIComponent(searchParams.get(key));
    } catch {
      // A malformed link is not a value
    }
  }

  // drop: other params the change makes meaningless
  const setValue = useCallback(
    (str, { replace = false, drop = [] } = {}) => {
      if (!str || str === initial) {
        searchParams.delete(key);
      } else {
        searchParams.set(key, encodeURIComponent(str));
      }
      drop.forEach((name) => searchParams.delete(name));

      navigate({ search: searchString(searchParams) }, { replace });
    },
    [initial, key, navigate, searchParams],
  );

  return [value, setValue];
};

// The config panel is a side panel: a toggle opens it (and drops its
// section when it closes)
export const togglePanelSearch = (search, panel) => {
  const params = new URLSearchParams(search);
  if (params.has(panel)) {
    params.delete(panel);
  } else {
    params.delete("section");
    params.set(panel, true);
  }
  return searchString(params);
};

// The config panel on a section
export const openConfigSearch = (search, section) => {
  const params = new URLSearchParams(search);
  params.set("config", true);
  params.set("section", section);
  return searchString(params);
};

export const useTogglePanel = (panel) => {
  const navigate = useNavigate();
  const location = useLocation();
  const open = new URLSearchParams(location.search).has(panel);

  const toggle = useCallback(
    () => navigate({ search: togglePanelSearch(location.search, panel) }),
    [navigate, location.search, panel],
  );

  return [open, toggle];
};
