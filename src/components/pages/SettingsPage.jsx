import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { assoc, dissoc } from "ramda";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { useSettings } from "@/hooks";
import { createSetOpenExportFolder } from "@/state";
import { selectOpenExportFolder } from "@/state/selectors";
import capability from "@/util/capability";

const SettingsPage = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [settings, setSettings] = useSettings();

  const theme = settings.theme || "system";
  const setTheme = (theme) => {
    if (theme === "system") {
      setSettings(dissoc("theme", settings));
    } else {
      setSettings(assoc("theme", theme, settings));
    }
  };

  const openExportFolder = useSelector(selectOpenExportFolder);

  return (
    <div className="p-4" data-testid="settings">
      <h1 className="text-4xl font-extrabold">{t("settings.title")}</h1>
      <div className="flex flex-row gap-4 justify-start items-center mt-4 max-w-sm">
        <Label htmlFor="settings-theme">{t("settings.theme.title")}</Label>
        <Select
          id="settings-theme"
          defaultValue={theme}
          onValueChange={setTheme}
        >
          <SelectTrigger aria-label={t("settings.theme.title")}>
            <SelectValue value={theme} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="system">{t("settings.theme.system")}</SelectItem>
            <SelectItem value="light">{t("settings.theme.light")}</SelectItem>
            <SelectItem value="dark">{t("settings.theme.dark")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {capability.electron && (
        <div className="mt-4 max-w-sm">
          <div className="flex flex-row gap-4 justify-start items-center">
            <Switch
              id="settings-open-export-folder"
              checked={openExportFolder}
              onCheckedChange={(open) =>
                dispatch(createSetOpenExportFolder(open))
              }
            />
            <Label htmlFor="settings-open-export-folder">
              {t("settings.openExportFolder.title")}
            </Label>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("settings.openExportFolder.description")}
          </p>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
