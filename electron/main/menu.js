import { Menu, app } from "electron";

import { getRecents } from "./config.js";
import { openGame } from "./game.js";
import { buildTemplate, t } from "./menuTemplate.js";
import { send } from "./util.js";

const isMac = process.platform === "darwin";

const openGameAndRedirect = () =>
  openGame()
    .then((slug) => slug && send("redirect", `/games/${slug}/map`))
    .catch((e) => send("alert", "Error", e.message, "error"));

export const setMenu = () => {
  const template = buildTemplate({
    isMac,
    appName: app.name,
    recents: getRecents(),
    t,
    send,
    open: openGameAndRedirect,
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
};
