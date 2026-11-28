import { useTranslation } from "react-i18next";

import ProblemsList from "@/components/problems/ProblemsList";

import { useGame } from "@/hooks";

const ProblemsPage = () => {
  const game = useGame();
  const { t } = useTranslation();

  return (
    <div className="p-4" data-testid={`game-${game.meta.slug}-problems`}>
      <h1 className="text-4xl font-extrabold">{t("problems.title")}</h1>
      <ProblemsList game={game} className="px-4 border rounded-xl max-w-3xl" />
    </div>
  );
};

export default ProblemsPage;
