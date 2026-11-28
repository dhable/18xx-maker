import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { Button } from "@/components/ui/button";

import GameType from "@/components/pages/load/GameType";

import { Link } from "@/router";
import { deleteGame } from "@/state";

const GameRow = ({ game }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  return (
    <div className="flex flex-row gap-3 justify-between border rounded-xl p-4">
      <div className="min-w-0">
        <div className="text-xl font-bold">
          <Link className="hover:underline" to={`/games/${game.slug}`}>
            {game.title}
          </Link>
        </div>
        {game.subtitle && <div className="text-base">{game.subtitle}</div>}
        {game.designer && (
          <div className="italic text-sm mt-1">
            {t("game.by")} {game.designer}
          </div>
        )}
        {game.publisher && game.publisher !== "self" && (
          <div className="text-sm mt-1" data-testid="game-row-publisher">
            {game.publisher}
          </div>
        )}
        <GameType type={game.type} className="mt-2" />
        {/* A game that can not be loaded can not open its page to forget it.
            An internal game is the only copy, so it is only deleted from its page */}
        {(game.type === "electron" || game.type === "system") && (
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() =>
              dispatch(deleteGame(game.slug, game.title)).catch(() => undefined)
            }
          >
            {t("game.type.system.forget")}
          </Button>
        )}
      </div>
    </div>
  );
};

export default GameRow;
