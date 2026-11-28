import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { compose } from "ramda";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import Alert from "@/components/Alert";
import Analytics from "@/components/Analytics";
import DropOverlay from "@/components/DropOverlay";
import LoadingOverlay from "@/components/LoadingOverlay";
import RenderState from "@/components/RenderState";
import ScrollToTop from "@/components/ScrollToTop";
import { ShortcutsDialog } from "@/components/Shortcuts";
import ValidateGame from "@/components/ValidateGame";
import ExportHost from "@/components/export/ExportHost";
import AppSidebar from "@/components/nav/AppSidebar";
import Header from "@/components/nav/Header";
import SetSvgColors from "@/components/svg/SetSvgColors";

import { ThemeProvider } from "@/context/ThemeProvider";
import { useBindings, useConfig, useEditor } from "@/hooks";
import { useMatch, useNavigate } from "@/router";
import {
  createAlert,
  createClearLoadingGame,
  createDownloadPercent,
  createProgressAlert,
  createSetAssets,
  createSetLoadingGame,
  createUpdate,
  loadGame,
  receiveGame,
} from "@/state";
import { sanitizeAssets } from "@/util/assets";
import capability from "@/util/capability";
import { sniffConfigFile } from "@/util/config";
import { captureFiles, isGameDrop } from "@/util/drop";
import { ELECTRON } from "@/util/loading";
import { useBooleanParam } from "@/util/query";
import { addRecent } from "@/util/recent";
import { getRenderInput } from "@/util/renderInput";
import * as idb from "@/util/storage/idb";
import * as opfs from "@/util/storage/opfs";

const Root = ({ children }) => {
  const { t } = useTranslation();
  // Render mode has no chrome, only the page
  const render = !!getRenderInput();
  const [print] = useBooleanParam("print");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { importConfig } = useConfig();
  const menuKeyRef = useRef(() => undefined);

  const dragOverHandler = (event) => {
    event.preventDefault();
  };
  // Everything read from the event happens before any await: a drop's items
  // are gone once the handler returns
  const captureDrop = (event) => {
    const files = captureFiles(event.dataTransfer);
    // The file system handle of a single dropped game
    let handle;
    if (files.length <= 1 && !capability.electron && capability.system) {
      try {
        handle = Promise.resolve(
          event.dataTransfer.items?.[0]?.kind === "file"
            ? event.dataTransfer.items[0].getAsFileSystemHandle()
            : undefined,
        );
        // A config drop never consumes the handle, do not leave a rejection
        // unhandled
        handle.catch(() => undefined);
      } catch {
        handle = undefined;
      }
    }

    return { files, file: files[0]?.file, handle };
  };
  const fileHandler = ({ file, handle }) => {
    if (handle) {
      // Anything that is not a file (dropped text, a link) has no handle
      return handle.then((h) =>
        h
          ? idb.saveGameHandle(h)
          : Promise.reject(new Error(t("alerts.dropNotFile"))),
      );
    }

    if (capability.electron) {
      return window.api.saveGamePath(file);
    }

    if (capability.internal) {
      return opfs.saveGameFile(file);
    }

    return Promise.reject(new Error(t("alerts.dropUnsupported")));
  };

  const loadingId = useRef(0);
  // The loading card gives way to the drop overlay
  const [dropOver, setDropOver] = useState(false);

  const alertError = (message) =>
    dispatch(createAlert(t("alerts.error"), message, "error"));

  const dropHandler = (event) => {
    event.preventDefault();

    // Do nothing if this isn't a file drop, in render mode or while a dialog
    // is open
    if (
      render ||
      document.querySelector('[role="dialog"]') ||
      !event.dataTransfer ||
      (event.dataTransfer.items && event.dataTransfer.items.length === 0) ||
      (event.dataTransfer.files && event.dataTransfer.files.length === 0)
    ) {
      return;
    }

    const dropped = captureDrop(event);

    // Only a game file (or a config file) can be dropped
    if (!isGameDrop(dropped.files)) {
      return alertError(t("alerts.dropGameOnly"));
    }

    // A config.json applies its settings, anything else is a game
    return sniffConfigFile(dropped.file)
      .then((imported) =>
        imported ? importConfig(imported) : openDroppedGame(dropped),
      )
      .catch((e) => alertError(e.message));
  };

  // Stores and reads the dropped game, with a loading state meanwhile. Only a
  // game that is really a file gets one; its errors go to the caller.
  const openDroppedGame = async (dropped) => {
    if (!dropped.file) {
      return fileHandler(dropped).then((slug) =>
        navigate(`/games/${slug}/map`),
      );
    }

    loadingId.current += 1;
    const id = loadingId.current;
    dispatch(createSetLoadingGame(dropped.file.name, id));
    try {
      const slug = await fileHandler(dropped);
      // A later drop took over
      if (id !== loadingId.current) return;
      // Loading reports its own errors
      let game;
      try {
        game = await dispatch(loadGame(slug));
      } catch {
        return;
      }
      if (id !== loadingId.current) return;
      addRecent(game);
      navigate(`/games/${slug}/map`);
    } finally {
      dispatch(createClearLoadingGame(id));
    }
  };

  const printCss = print
    ? `
body {
  overflow: hidden;
  background: transparent;
}
`
    : null;

  useEffect(() => {
    // A capture window of an export only has the game it shows
    if (capability.electron && !render) {
      const onGame = (game) => dispatch(receiveGame(game));

      window.api.onAlert(compose(dispatch, createAlert));
      window.api.onAssets((id, assets) =>
        dispatch(createSetAssets(`${ELECTRON}:${id}`, sanitizeAssets(assets))),
      );
      window.api.onGame(onGame);
      window.api.onProgress(compose(dispatch, createProgressAlert));
      window.api.onRedirect(navigate);
      window.api.onMenu((key) => menuKeyRef.current(key));
      window.api.onUpdate(compose(dispatch, createUpdate));
      window.api.onDownloadProgress(compose(dispatch, createDownloadPercent));

      return () => {
        window.api.off();
      };
    }
  }, [dispatch, navigate, render]);

  // The game of the last session is loaded on start, so what needs the game
  // (the export menu) works before a game page is opened. A game page loads
  // its own game.
  const loadedSlug = useSelector((state) => state.loadedGame?.slug);
  const onGamePage = !!useMatch("/games/:slug/*");
  const hasGame = useSelector((state) => !!state.game);
  useEffect(() => {
    if (!render && loadedSlug && !hasGame && !onGamePage) {
      dispatch(loadGame(loadedSlug, true)).catch(() => undefined);
    }
    // Once, on start
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [shortcuts, setShortcuts, runKey] = useBindings();
  menuKeyRef.current = runKey;
  const inEditor = useEditor();

  return (
    <div
      id="dropzone"
      onDragOver={dragOverHandler}
      onDrop={dropHandler}
      className={clsx(capability.electron ? "electron" : "site")}
    >
      <ThemeProvider delayDuration={500}>
        <ScrollToTop>
          {inEditor || render ? (
            children
          ) : (
            <SidebarProvider>
              <AppSidebar />
              <SidebarInset className="w-full h-screen overflow-auto">
                <Header />
                {children}
              </SidebarInset>
            </SidebarProvider>
          )}
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            style={{ height: 0, width: 0, position: "absolute" }}
          >
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                markerUnits="strokeWidth"
                orient="auto-start-reverse"
              >
                <path
                  d="M 0 0 L 8 4 L 8 6 L 0 10 z"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </marker>
              <clipPath id="hexClipPath">
                <polygon points="-86.0252,0 -43.0126,-74.5 43.0126,-74.5 86.0252,0 43.0126,74.5 -43.0126,74.5" />
              </clipPath>
              <clipPath id="hexBleedClipPath">
                <polygon points="-98.1495,0 -49.07475,-85 49.07475,-85 98.1495,0 49.07475,85 -49.07475,85" />
              </clipPath>
              <clipPath id="hexBleedClipPathDie">
                <polygon points="-98.1495,0 -54.84825,-75 54.84825,-75 98.1495,0 54.84825,75 -54.84825,75" />
              </clipPath>
              <clipPath id="hexBleedClipPathDieTop">
                <polygon points="-98.1495,0 -49.07475,-85 49.07475,-85 98.1495,0 54.84825,75 -54.84825,75" />
              </clipPath>
              <clipPath id="hexBleedClipPathDieBottom">
                <polygon points="-98.1495,0 -54.84825,-75 54.84825,-75 98.1495,0 49.07475,85 -49.07475,85" />
              </clipPath>
            </defs>
          </svg>
          <SetSvgColors />
          <ValidateGame />
          {render ? (
            <RenderState />
          ) : (
            <>
              <Alert />
              <LoadingOverlay hidden={dropOver} />
              <DropOverlay disabled={print} onChange={setDropOver} />
              <ExportHost />
              <ShortcutsDialog open={shortcuts} onOpenChange={setShortcuts} />
            </>
          )}
        </ScrollToTop>
        <style>{printCss}</style>
      </ThemeProvider>
      {!render && <Analytics />}
    </div>
  );
};

export default Root;
