import { keys, map, path } from "ramda";

import { companyThemes, mapThemes } from "@/data";

// The cutlines, margin and bleed of a page of printed items
const printMargins = [
  {
    group: [
      { name: "cutlines", root: true, dimension: true, description: false },
      {
        name: "cutlinesOffset",
        root: true,
        dimension: true,
        description: false,
      },
    ],
  },
  {
    group: [
      { name: "margin", root: true, dimension: true, description: false },
      { name: "bleed", root: true, dimension: true, description: false },
    ],
  },
];

const getThemeOptions = (theme) =>
  map(
    (value) => ({
      value,
      label: path([value, "name"], theme),
    }),
    keys(theme),
  );

// The section names are in links (?config=true&section=tokens): renaming one
// breaks them.
export const sections = [
  {
    section: "colors",
    items: [
      {
        name: "theme",
        root: true,
        options: getThemeOptions(mapThemes),
        themePreview: "map",
      },
      {
        name: "companiesTheme",
        root: true,
        options: getThemeOptions(companyThemes),
        themePreview: "companies",
      },
      {
        name: "companySvgLogos",
        root: true,
      },
    ],
  },
  {
    section: "layout",
    items: [
      {
        group: [
          {
            name: "margin",
            root: true,
            dimension: true,
          },
        ],
      },
      {
        group: [
          {
            name: "paperWidth",
            path: "paper.width",
            dimension: true,
            description: false,
          },
          {
            name: "paperHeight",
            path: "paper.height",
            dimension: true,
            description: false,
          },
        ],
      },
      {
        name: "paperMargins",
        path: "paper.margins",
        dimension: true,
        description: false,
      },
      {
        paperSizes: true,
      },
      {
        name: "printScale",
        root: true,
      },
    ],
  },
  {
    section: "maps",
    items: [
      {
        name: "coords",
        root: true,
      },
      {
        name: "straightCityNames",
        root: true,
      },
      {
        name: "tileCompanies",
        root: true,
      },
      ...printMargins,
      {
        note: "pagination",
      },
    ],
  },
  {
    section: "tiles",
    items: [
      {
        group: [
          {
            name: "id",
          },
          {
            name: "mapWidth",
            dimension: true,
          },
        ],
      },
      {
        name: "colorblind",
      },
    ],
  },
  {
    section: "currency",
    items: [
      {
        note: "description",
      },
      {
        name: "border",
      },
      {
        name: "offboard",
      },
      {
        name: "terrain",
      },
      {
        name: "value",
      },
    ],
  },
  {
    section: "fonts",
    items: [
      { note: "gameFonts", gameKey: "fonts" },
      {
        fontRole: "body",
        fields: ["family", "size", "weight", "style"],
      },
      {
        fontRole: "title",
        fields: ["family", "size", "weight", "style"],
      },
    ],
  },
  {
    section: "data",
    items: [{ name: "allowGameConfig", root: true }],
  },
];
