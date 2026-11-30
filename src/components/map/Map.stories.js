import { createElement as h } from "react";

import Map from "@/components/map/Map";

import { useConfig, useGame } from "@/hooks";

const MapStory = ({ coords, hexWidth }) => {
  const game = useGame();
  const { config } = useConfig();

  return h(Map, {
    name: game.meta.id,
    game,
    config: {
      ...config,
      coords,
      tiles: { ...config.tiles, mapWidth: hexWidth },
    },
    variation: 0,
  });
};

export default {
  title: "Map/Map",
  component: Map,
  render: (args) => h(MapStory, args),
  parameters: {
    layout: "centered",
    game: "18Test",
    svg: { width: 1000, height: 760, viewBox: "0 0 1560 1180" },
  },
  args: {
    coords: "edge",
    hexWidth: 133.858,
  },
  argTypes: {
    coords: {
      control: { type: "select" },
      options: ["none", "edge", "outside", "inside"],
    },
    hexWidth: { control: { type: "range", min: 100, max: 150, step: 10 } },
  },
};

export const Standard = {};

export const OutsideCoordinates = { args: { coords: "outside" } };

export const InsideCoordinates = { args: { coords: "inside" } };

export const NoCoordinates = { args: { coords: "none" } };
