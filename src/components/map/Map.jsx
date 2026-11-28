import { useId, useMemo } from "react";

import { useColor } from "@/components/Color";
import Hex from "@/components/hex/Hex";
import Coordinates from "@/components/map/Coordinates";
import Frame, { FrameTitle } from "@/components/map/Frame";
import Hexsides from "@/components/map/Hexsides";

import { halvesPolygon } from "@/util/hexClip";
import { getMapData, toAlpha, toCoords } from "@/util/map";

// The layers of the hexes, bottom to top (see components/hex/Hex)
const LAYERS = ["fill", "outline", "river", "content"];

// The coordinate of a hex inside it, for the "inside" coordinates
const InsideId = ({ coord }) => {
  const { c } = useColor();
  return (
    <text
      fill={c("ink")}
      fontFamily="display"
      fontWeight="bold"
      fontSize="11"
      textAnchor="middle"
      x={0}
      y={-46}
    >
      {coord}
    </text>
  );
};

const Map = ({ name, game, config, variation }) => {
  const coords = config.coords;
  const hexWidth = config.tiles.mapWidth;
  const clipBase = `mapClip${useId().replace(/:/g, "")}`;

  const data = useMemo(
    () => getMapData(game, coords, hexWidth, variation),
    [game, coords, hexWidth, variation],
  );

  if (!data.map) {
    return null;
  }

  // Every hex on the map, once per coordinate
  const placed = data.hexes.flatMap((hex, h) =>
    (Array.isArray(hex.hexes) ? hex.hexes : [])
      .map(toCoords)
      .flatMap((xy, i) => {
        if (!xy) return [];
        const [x, y] = xy;
        const coord = `${toAlpha(y)}${x}`;
        const halves = data.trimHalves(x, y);
        return [
          {
            hex,
            coord,
            key: `${name}-${hex.variation}-${h}-${i}-${coord}`,
            transform: `translate(${data.hexX(x, y)} ${data.hexY(x, y)}) scale(${data.scale})`,
            clip: halves.length > 0 ? halvesPolygon(halves) : undefined,
          },
        ];
      }),
  );

  const clipped = placed.filter((p) => p.clip);
  const clipId = (p) => `${clipBase}-${p.key.replace(/[^\w-]/g, "_")}`;

  const layer = (name) =>
    placed.map((p) => (
      <g
        key={`${name}-${p.key}`}
        transform={p.transform}
        clipPath={p.clip ? `url(#${clipId(p)})` : undefined}
      >
        {name === "id" ? (
          <InsideId coord={p.coord} />
        ) : (
          <Hex hex={p.hex} layer={name} />
        )}
      </g>
    ));

  const title =
    data.title === false ? null : (data.title ?? game.info.title ?? null);

  return (
    <>
      {clipped.length > 0 && (
        <defs>
          {clipped.map((p) => (
            <clipPath key={p.key} id={clipId(p)}>
              <polygon points={p.clip} />
            </clipPath>
          ))}
        </defs>
      )}
      <Frame data={data} />
      {data.frame && <FrameTitle data={data} title={title} />}
      {LAYERS.map((name) => (
        <g key={name}>{layer(name)}</g>
      ))}
      <Hexsides data={data} />
      {coords === "inside" && <g>{layer("id")}</g>}
      <Coordinates {...data} />
    </>
  );
};

export default Map;
