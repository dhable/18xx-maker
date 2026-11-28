import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { addIndex, find, is, map, propEq } from "ramda";

import { ArrowBigLeft, Bolt, RefreshCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import KeyLabel from "@/components/KeyLabel";
import ExportButton from "@/components/export/ExportButton";
import PrintButton from "@/components/page/PrintButton";

import { useConfig, useGame } from "@/hooks";
import { Link, useLocation, useMatch, useNavigate } from "@/router";
import { refreshGame } from "@/state";
import { trackEvent } from "@/util/analytics";
import capability from "@/util/capability";
import { gameNav } from "@/util/gameNav";
import {
  openConfigSearch,
  useBooleanParam,
  useIntParam,
  useTogglePanel,
} from "@/util/query";

const Toolbar = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { search } = useLocation();

  const [paginated, togglePagination] = useBooleanParam("paginated");
  const [config, toggleConfig] = useTogglePanel("config");
  const [variation, setVariation] = useIntParam("variation", 0);

  const game = useGame();
  const { gameConfigIgnored } = useConfig();
  const slug = game.meta.slug;

  const match = useMatch("/games/:slug/:section/*");
  const item = find(propEq(match.params.section, "section"), gameNav);

  // An unknown section has nothing to show
  if (!item) {
    return null;
  }

  const onRefresh = (event) => {
    event.preventDefault();
    trackEvent("refresh", location);
    dispatch(refreshGame());
  };

  return (
    <div className="z-40 print:hidden fixed top-4 left-4 rounded-sm border p-1 flex flex-row gap-0.5 bg-background justify-start items-center">
      <Button asChild variant="outline" className="px-2 h-8 m-0 shrink-0">
        <Link to={`/games/${slug}`}>
          <ArrowBigLeft width="24" height="24" />
          <span className="max-md:sr-only">{t("game.info")}</span>
        </Link>
      </Button>
      <Separator orientation="vertical" />
      <Toggle
        onPressedChange={toggleConfig}
        pressed={config}
        variant="outline"
        className="rounded-sm px-2 h-8 m-0 shrink-0"
      >
        <Bolt className="w-6 h-6" />
        <span className="max-md:sr-only">{t("config.toggle")}</span>
      </Toggle>
      {gameConfigIgnored && (
        <>
          <Separator orientation="vertical" />
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  variant="outline"
                  className="border rounded-sm px-2 h-8 m-0 shrink-0"
                >
                  <Link
                    to={{ search: openConfigSearch(search, "data") }}
                    data-testid="game-config-ignored"
                  >
                    <TriangleAlert className="size-6 text-amber-600 dark:text-amber-400" />
                    <span className="max-md:sr-only">
                      {t("config.gameConfigIgnored.short")}
                    </span>
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("config.gameConfigIgnored.tooltip")}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </>
      )}
      {!capability.electron && game.meta.type === "system" && (
        <>
          <Separator orientation="vertical" />
          <Button
            variant="outline"
            className="border rounded-sm px-2 h-8 m-0 shrink-0"
            onClick={onRefresh}
          >
            <RefreshCw className="size-6" />
            <span className="max-md:sr-only">{t("refresh.refresh")}</span>
          </Button>
        </>
      )}
      <Separator orientation="vertical" />
      <Select
        value={item.section}
        onValueChange={(section) =>
          navigate({
            pathname: `/games/${slug}/${section}`,
            search,
          })
        }
        className="w-60"
      >
        <SelectTrigger
          aria-label={t("game.sections")}
          className="w-auto shrink-0"
        >
          <SelectValue value={item.section} className="w-60" />
        </SelectTrigger>
        <SelectContent>
          {map((item) => {
            return (
              <SelectItem
                key={item.section}
                value={item.section}
                disabled={item.disabled?.(game)}
                className="w-48 flex flex-row"
              >
                {item.key && (
                  <span className="mr-2">
                    <u>{item.key}</u>:
                  </span>
                )}
                {t(`game.nav.${item.section}`)}
              </SelectItem>
            );
          }, gameNav)}
        </SelectContent>
      </Select>
      <Separator orientation="vertical" />
      {capability.electron ? <ExportButton /> : <PrintButton />}
      {item.section === "map" && is(Array, game.map) && (
        <Select
          value={`${variation}`}
          onValueChange={(value) => setVariation(parseInt(value))}
        >
          <SelectTrigger
            aria-label={t("game.map.variation")}
            className="ml-2 w-auto shrink-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {addIndex(map)(
              (m, i) => (
                <SelectItem key={`variation-${i}`} value={`${i}`}>
                  {m.name}
                </SelectItem>
              ),
              game.map,
            )}
          </SelectContent>
        </Select>
      )}
      {item.pagination && (
        <div className="ml-2 flex shrink-0 flex-row gap-2 justify-start items-center whitespace-nowrap">
          <Label htmlFor="paginate-switch">
            <KeyLabel text={t("game.paginated")} shortcut="n" />
          </Label>
          <Switch
            id="paginate-switch"
            checked={paginated}
            onCheckedChange={togglePagination}
          />
        </div>
      )}
    </div>
  );
};

export default Toolbar;
