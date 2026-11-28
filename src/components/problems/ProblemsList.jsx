import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { Badge } from "@/components/ui/badge";

import { Link } from "@/router";
import { selectGameProblems } from "@/state";

// More rows than this are a sign of one mistake repeated, not worth the page
const MAX_ISSUES = 200;

// The text of a problem of the game file (see src/util/gameValidation.js)
export const issueText = (t, issue) =>
  issue.code === "deprecated"
    ? t([
        `problems.deprecations.${issue.params.key}`,
        "problems.deprecated-generic",
      ])
    : t(`problems.${issue.code}`, issue.params);

const Problem = ({ issue }) => {
  const { t } = useTranslation();
  const label =
    issue.code === "deprecated"
      ? "problems.deprecated"
      : issue.code === "failed"
        ? "problems.warning"
        : "problems.error";

  return (
    <li className="flex flex-row gap-3 py-3 border-t first:border-t-0">
      <div>
        <Badge
          variant={issue.severity === "warning" ? "outline" : "destructive"}
        >
          {t(label)}
        </Badge>
      </div>
      <div className="min-w-0">
        <p className="font-mono text-sm break-words">
          {issue.pointer || t("problems.root")}
        </p>
        <p>{issueText(t, issue)}</p>
      </div>
    </li>
  );
};

// The problems of the game as rows, with the place of each in the game file
// (its pointer). className: of the list box.
const ProblemsList = ({ game, className }) => {
  const { t } = useTranslation();
  const slug = game.meta.slug;
  const issues = useSelector((state) => selectGameProblems(state, slug));

  const shown = useMemo(() => issues?.slice(0, MAX_ISSUES) || [], [issues]);

  return (
    <>
      {issues === undefined ? (
        <p className="my-4">{t("problems.checking")}</p>
      ) : issues.length === 0 ? (
        <p className="my-4">{t("problems.none")}</p>
      ) : (
        <>
          <p className="my-4">
            {t("problems.count", {
              count: issues.length,
              title: game.info.title,
            })}
          </p>
          <ul className={className}>
            {shown.map((issue, index) => (
              <Problem key={index} issue={issue} />
            ))}
          </ul>
          {issues.length > shown.length && (
            <p className="my-2">
              {t("problems.more", { count: issues.length - shown.length })}
            </p>
          )}
        </>
      )}
      <p className="my-4">
        <Link className="underline" to="/docs/games/schemas">
          {t("problems.docs")}
        </Link>
      </p>
    </>
  );
};

export default ProblemsList;
