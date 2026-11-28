import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { createAlert } from "@/state";
import { selectAssets, selectOpenExportFolder } from "@/state/selectors";
import { exportDefaults, planExport } from "@/util/exportPlan";

const Field = ({ id, label, children }) => (
  <div className="flex flex-col gap-1">
    <Label htmlFor={id}>{label}</Label>
    {children}
  </div>
);

// The value of the variation select that is every variation
const ALL = "all";

// The options of an export of the game, and the export: the files are planned
// here (only while the panel is open) and exported by the main process (window.api.export), which answers
// when it is over. layers is { defaultConfig, userConfig, storedConfig }.
const ExportOptions = ({ game, layers, open, onOpenChange }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const reveal = useSelector(selectOpenExportFolder);
  const assets = useSelector(selectAssets);

  // The options start as the game's `exports` and the defaults say
  const [initial] = useState(() => exportDefaults(game));
  const [variation, setVariation] = useState(
    initial.variation === null ? ALL : String(initial.variation),
  );
  const [out, setOut] = useState();
  const [running, setRunning] = useState(false);

  const variations = Array.isArray(game.map) && game.map.length > 1;

  // Back to what the game file says, what the options start as
  const reset = () => {
    setVariation(initial.variation === null ? ALL : String(initial.variation));
  };

  const options = () => ({
    variation: variation === ALL ? null : Number(variation),
  });
  // How many files the choice exports, to tell when it is none (a game
  // without a map)
  const count = useMemo(
    () =>
      open
        ? planExport(game, layers, {
            variation: variation === ALL ? null : Number(variation),
          }).jobs.length
        : null,
    [game, layers, open, variation],
  );
  const problem = count === 0 && t("export.noFiles");

  const chooseFolder = async () => {
    const folder = await window.api.chooseExportFolder();
    if (folder) setOut(folder);
  };

  const run = async () => {
    setRunning(true);
    try {
      const result = await window.api.export({
        ...planExport(game, layers, options(), assets),
        out,
        reveal,
      });
      // A dialog that was cancelled leaves the options open
      if (!(result.cancelled && result.total === 0)) onOpenChange(false);
    } catch (error) {
      dispatch(createAlert(t("export.failed"), error.message, "error"));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Sheet
      open={open}
      // Its cancel button is in here, so it stays while an export runs
      onOpenChange={(next) =>
        running && !next ? undefined : onOpenChange(next)
      }
    >
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {t("export.optionsTitle", { title: game.info.title })}
          </SheetTitle>
          <SheetDescription>{t("export.optionsDescription")}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 py-4">
          {variations && (
            <Field id="export-variation" label={t("export.variation")}>
              <Select
                value={variation}
                disabled={running}
                onValueChange={setVariation}
              >
                <SelectTrigger id="export-variation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>
                    {t("export.allVariations")}
                  </SelectItem>
                  {game.map.map((variant, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {variant.name ||
                        t("export.variationNumber", { n: i + 1 })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          <div className="flex flex-col gap-2">
            <span className="font-medium" id="export-destination">
              {t("export.destination")}
            </span>
            <p className="text-sm break-all" aria-live="polite">
              {out || t("export.destinationAsk")}
            </p>
            <Button
              variant="outline"
              aria-describedby="export-destination"
              disabled={running}
              onClick={chooseFolder}
            >
              {t("export.chooseFolder")}
            </Button>
          </div>

          {problem && (
            <p role="alert" className="text-sm text-error">
              {problem}
            </p>
          )}
        </div>

        <SheetFooter className="gap-2">
          {running && (
            <Button variant="outline" onClick={() => window.api.cancelExport()}>
              {t("export.cancel")}
            </Button>
          )}
          <Button variant="outline" disabled={running} onClick={reset}>
            {t("export.reset")}
          </Button>
          <Button disabled={running || !!problem} onClick={run}>
            {running ? t("export.running") : t("export.run")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default ExportOptions;
