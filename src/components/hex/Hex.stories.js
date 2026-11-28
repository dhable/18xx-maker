import { Fragment, createElement as h } from "react";

import Hex from "@/components/hex/Hex";

import { colorSelect } from "../../../.storybook/controls.js";

const LAYERS = ["fill", "outline", "river", "content"];

// One hex with every layer, the way the map draws it
const HexStory = ({
  terrain,
  color,
  city,
  cityColor,
  scheme,
  label,
  town,
  name,
  cost,
  river,
}) => {
  const hex = {
    hexes: ["A1"],
    terrain,
    ...(color ? { color } : {}),
    ...(city ? { city: { color: cityColor, label, scheme } } : {}),
    ...(town ? { town: true } : {}),
    ...(name ? { name } : {}),
    ...(cost !== "" && cost !== undefined ? { cost: Number(cost) } : {}),
    ...(river ? { river: JSON.parse(river) } : {}),
  };
  return h(
    Fragment,
    null,
    LAYERS.map((layer) => h(Hex, { key: layer, hex, layer })),
  );
};

export default {
  title: "Map/Hex",
  component: Hex,
  render: (args) => h(HexStory, args),
  parameters: { svg: true },
  args: {
    terrain: "plain",
    color: "",
    city: false,
    cityColor: "red",
    scheme: "light",
    label: "1",
    town: false,
    name: "",
    cost: "",
    river: "",
  },
  argTypes: {
    terrain: {
      control: { type: "select" },
      options: ["plain", "water", "river", "mountain"],
    },
    color: colorSelect(),
    city: { control: { type: "boolean" } },
    cityColor: colorSelect(["red", "blue", "yellow", "purple", "black"]),
    scheme: { control: { type: "select" }, options: ["light", "dark"] },
    label: {
      control: { type: "select" },
      options: [
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
      ],
    },
    town: { control: { type: "boolean" } },
    name: { control: { type: "text" } },
    cost: { control: { type: "text" } },
    river: { control: { type: "text" } },
  },
};

export const Plain = {};

export const Mountain = { args: { terrain: "mountain" } };

export const Water = { args: { terrain: "water" } };

export const River = { args: { terrain: "river", river: "[[1, 4], [2, 6]]" } };

export const RiverGlyph = { args: { terrain: "river" } };

export const LightCity = {
  args: { city: true, cityColor: "purple", label: "1", name: "Pittsburgh" },
};

export const DarkCity = {
  args: {
    city: true,
    cityColor: "red",
    scheme: "dark",
    label: "A",
    name: "Cincinnati",
  },
};

export const Town = { args: { town: true, name: "Wheeling" } };

export const Cost = { args: { town: true, name: "Erie", cost: "3" } };

export const CustomColor = { args: { color: "#ea8c83" } };
