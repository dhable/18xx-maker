import {
  adjust,
  assoc,
  complement,
  compose,
  curry,
  equals,
  filter,
  fromPairs,
  ifElse,
  is,
  isNil,
  length,
  map,
  mergeAll,
  pick,
  split,
  tap,
  toPairs,
  zipObj,
} from "ramda";

import { titleToFilename } from "./titleFilename.js";

export { titleToFilename };

export const parseSlug = compose(
  ifElse(
    compose(equals(1), length),
    compose(assoc("type", "bundled"), zipObj(["id"])),
    zipObj(["type", "id"]),
  ),
  split(":"),
);

export const log = tap(console.log.bind(console));

export const compact = filter(complement(isNil));

export const mapKeys = curry((fn, obj) =>
  fromPairs(map(adjust(0, fn), toPairs(obj))),
);

export const linear = curry((percent, p1, p2) => [
  p1[0] * percent + p2[0] * (1.0 - percent),
  p1[1] * percent + p2[1] * (1.0 - percent),
]);

export const midpoint = linear(0.5);

export const inchesToCss = (inches) => `${inches}in`;
export const unitsToInches = (units) => units / 100.0;
export const unitsToCss = compose(inchesToCss, unitsToInches);

// The print scale is a percentage that corrects for printers that print a bit
// too big or too small. The range matches `printScale` in the config schema.
export const MIN_PRINT_SCALE = 50;
export const MAX_PRINT_SCALE = 200;

// A print scale from anything a config can hold (the URL gives a string):
// a number inside the range, 100 when it is empty or not a number
export const parsePrintScale = (value) => {
  const scale =
    value === null || value === undefined || value === "" ? NaN : Number(value);
  if (!Number.isFinite(scale)) {
    return 100;
  }
  return Math.min(MAX_PRINT_SCALE, Math.max(MIN_PRINT_SCALE, scale));
};

// The paper the layout is worked out on when the print is scaled: the content
// is zoomed by the scale, so it is laid out on a paper that is the real one
// divided by it. At 100 it is the same paper. Margins that are not a number
// (per side) are left as they are.
export const layoutPaper = (paper, printScale = 100) => {
  const scale = parsePrintScale(printScale);
  if (scale === 100) {
    return paper;
  }

  const factor = scale / 100;
  return {
    ...paper,
    width: paper.width / factor,
    height: paper.height / factor,
    ...(is(Number, paper.margins) && { margins: paper.margins / factor }),
  };
};

// A page size in inches ("8.51in", for a page of 0.25in margins) for a page
// with its content zoomed by the print scale: the content grows, the margins
// stay the same.
export const scalePageSize = (size, printScale = 100, margins = 0.5) => {
  const scale = parsePrintScale(printScale);
  if (scale === 100) {
    return size;
  }
  return `${(parseFloat(size) - margins) * (scale / 100) + margins}in`;
};

export const printableWidth = ({ width, margins }) => {
  let margin = 0;
  if (is(Number, margins)) {
    margin += 2 * margins;
  } else {
    margin += margins.left + margins.right;
  }

  return width - margin;
};

export const printableHeight = ({ height, margins }) => {
  let margin = 0;
  if (is(Number, margins)) {
    margin += 2 * margins;
  } else {
    margin += margins.top + margins.bottom;
  }

  return height - margin;
};

export const equalPages = (total, page) => {
  total = total || 0;
  page = page || 1;

  let pages = Math.ceil(total / page);

  let result = new Array(pages);
  result.fill(total / pages);
  return result;
};

// Font props from the element's own props, then the arguments, then these
// defaults. An argument that is null or undefined still replaces a default
// (the text then has no value for it): print output depends on that, so it
// must not change.
export const getFontProps = (props, size, weight, family, style) => {
  return mergeAll([
    {
      fontFamily: "display",
      fontSize: 12,
      fontStyle: "regular",
      fontWeight: "bold",
    },
    {
      fontFamily: family,
      fontSize: size,
      fontStyle: style,
      fontWeight: weight,
    },
    pick(["fontFamily", "fontSize", "fontStyle", "fontWeight"], props),
  ]);
};

export const addPaginationData = (data, config) => {
  // Pull data we need from the config
  const { paper, cutlines, cutlinesOffset, bleed, margin } = config;
  const { margins, width: pageWidth, height: pageHeight } = paper;
  const splitPages = equalPages;
  const cutlinesAndBleed = cutlines + bleed;

  const printableWidth = pageWidth - 2.0 * margins;
  const printableHeight = pageHeight - 2.0 * margins;

  const usableWidth = printableWidth - 2.0 * cutlinesAndBleed;
  const usableHeight = printableHeight - 2.0 * cutlinesAndBleed;

  const contentWidth = data.totalWidth + 2.0 * margin;
  const contentHeight = data.totalHeight + 2.0 * margin;

  const portraitPages =
    splitPages(contentWidth, usableWidth).length *
    splitPages(contentHeight, usableHeight).length;
  const landscapePages =
    splitPages(contentWidth, usableHeight).length *
    splitPages(contentHeight, usableWidth).length;
  const landscape = landscapePages < portraitPages;
  const pages = landscape ? landscapePages : portraitPages;

  const xPages = landscape
    ? splitPages(contentWidth, usableHeight)
    : splitPages(contentWidth, usableWidth);
  const yPages = landscape
    ? splitPages(contentHeight, usableWidth)
    : splitPages(contentHeight, usableHeight);

  let humanWidth = `${Math.ceil(data.totalWidth / 100.0)}in`;
  let humanHeight = `${Math.ceil(data.totalHeight / 100.0)}in`;

  const measurements = {
    margin,
    cutlines,
    cutlinesOffset,
    bleed,
    cutlinesAndBleed,

    contentWidth,
    contentHeight,

    printableWidth: landscape ? printableHeight : printableWidth,
    printableHeight: landscape ? printableWidth : printableHeight,

    usableWidth: landscape ? usableHeight : usableWidth,
    usableHeight: landscape ? usableWidth : usableHeight,

    pageWidth: landscape ? pageHeight : pageWidth,
    pageHeight: landscape ? pageWidth : pageHeight,
    margins,
  };

  return {
    ...data,
    splitPages,
    portraitPages,
    landscapePages,
    landscape,
    pages,
    xPages,
    yPages,

    humanWidth,
    humanHeight,

    ...measurements,

    css: {
      ...(data.css || {}),
      ...map(unitsToCss, measurements),
    },
  };
};

// borrowed from rambda defaultTo
// Copyright (c) 2017 Dejan Toteff
function flagIs(inputArguments) {
  return (
    inputArguments === undefined ||
    inputArguments === null ||
    Number.isNaN(inputArguments) === true
  );
}

// borrowed from rambda defaultTo
// Copyright (c) 2017 Dejan Toteff
export function multiDefaultTo(defaultArgument, ...inputArguments) {
  if (arguments.length === 1) {
    return (..._inputArguments) =>
      multiDefaultTo(defaultArgument, ..._inputArguments);
  }

  const limit = inputArguments.length - 1;
  let len = limit + 1;
  let ready = false;
  let holder;

  while (!ready) {
    const instance = inputArguments[limit - len + 1];

    if (len === 0) {
      ready = true;
    } else if (flagIs(instance)) {
      len -= 1;
    } else {
      holder = instance;
      ready = true;
    }
  }

  return holder === undefined ? defaultArgument : holder;
}
