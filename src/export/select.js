// The documents of an export list that the options ask for: every map
// variation, or only one.
// Plain JS: no Node APIs, no DOM.
export const selectDocs = (docs, { variation }) =>
  docs.filter(
    (doc) =>
      variation === undefined ||
      doc.variation === undefined ||
      doc.variation === variation,
  );
