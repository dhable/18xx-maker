// The fields that were renamed. Each old name still works and shows a
// deprecation warning: `key` is the message in problems.deprecations, `old`
// and `now` are the pointers of the field under its old and its new name.
// Each old name is also in 18Broken.json.
export const renames = [
  {
    key: "info_titleSize",
    old: "info.titleSize",
    now: "info.titleFontSize",
    value: 100,
  },
  {
    key: "info_subtitleSize",
    old: "info.subtitleSize",
    now: "info.subtitleFontSize",
    value: 30,
  },
  {
    key: "info_designerSize",
    old: "info.designerSize",
    now: "info.designerFontSize",
    value: 20,
  },
];

const base = () => ({
  info: { title: "Deprecated", subtitle: "s", designer: "d", publisher: "p" },
  meta: { id: "Deprecated", type: "bundled", slug: "Deprecated" },
});

const put = (data, pointer, value) => {
  const keys = pointer.split(/[.[\]]+/).filter(Boolean);
  keys.slice(0, -1).reduce((node, key, i) => {
    node[key] ??= /^\d+$/.test(keys[i + 1]) ? [] : {};
    return node[key];
  }, data)[keys.at(-1)] = structuredClone(value);
  return data;
};

// A game with every renamed field under its old name
export const deprecatedGame = () =>
  renames.reduce((game, r) => put(game, r.old, r.value), base());

// The same game with the new names
export const renamedGame = () =>
  renames.reduce((game, r) => put(game, r.now, r.value), base());

// The same game with both names of every renamed field
export const bothGame = () =>
  renames.reduce(
    (game, r) => put(put(game, r.old, r.value), r.now, r.value),
    base(),
  );
