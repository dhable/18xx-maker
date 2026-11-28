import { is, isNil } from "ramda";

import MapPaginated from "@/components/map/MapPaginated";
import MapSingle from "@/components/map/MapSingle";

import { useConfig, useGame } from "@/hooks";
import { useBooleanParam, useIntParam } from "@/util/query";

const MapPage = () => {
  const { config } = useConfig();
  const game = useGame();

  const [paginated] = useBooleanParam("paginated");
  const [variation, setVariation] = useIntParam("variation", 0);

  if (is(Array, game.map) && isNil(variation)) {
    setVariation(0);
  }

  return (
    <>
      {paginated ? (
        <MapPaginated {...{ game, config, variation }} />
      ) : (
        <MapSingle {...{ game, config, variation }} />
      )}
    </>
  );
};

export default MapPage;
