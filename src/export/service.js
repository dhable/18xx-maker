import { assetsProblem } from "./assets.js";
import { createPageCapture } from "./page.js";
import { runExport } from "./run.js";
import { gameFolder } from "./sink.js";

// The export of the app, as the main process runs it. Everything that touches
// Electron is passed in, so this does not know about windows, dialogs or file
// systems:
//
// dialogs     { chooseFolder(title) -> folder | undefined }
// openPool    ({ id, game, config, assets }) -> a pool of capture slots (see
//             createPool) of a game in render mode. Closing it closes them.
// createSink  (out) -> { write(relPath, bytes) }
// show        (out, relPath) shows a file in its folder, called only when the
//             request asks for it (reveal)
// concurrency how many files are captured at the same time
// assetsOf    (request) -> the custom images of the game (see util/assetNames)
//             for a game whose images the main process reads from its folder,
//             or undefined for any other. The assets in the request are then
//             ignored: a page can not name images for a game that has a folder.
//             Other games may send their images in the request (`assets`),
//             which are capped in validateRequest.
// pageOptions timeouts for createPageCapture
//
// A request is what the renderer plans (see util/exportPlan):
//   { id, game, config, jobs, out?, reveal?, assets? }
// where jobs is [{ doc, format, path }] (see exportJobs), config is the layers
// below the game's own, and reveal shows the last file in its
// folder when the export is done, and out is a folder chosen before (otherwise a dialog
// asks).
//
// run(owner, request, ui) resolves with { done, total, failed, cancelled, out }
// ui is { progress(title, message, percent), alert(title, message, type) }.
// An owner (a window) has one export at a time.

// A name in the output folder: relative, and not going up from it
export const plainName = (name) =>
  typeof name === "string" &&
  name !== "" &&
  !name.includes("\0") &&
  !/^([\\/]|[a-zA-Z]:)/.test(name) &&
  !name.split(/[\\/]/).includes("..");

const invalid = (message) => new Error(`Invalid export: ${message}`);

export const validateRequest = (request) => {
  if (!request || typeof request !== "object") throw invalid("no request");
  const { game, jobs } = request;
  if (!game || typeof game !== "object") throw invalid("no game");
  if (typeof request.id !== "string" || request.id === "") {
    throw invalid("no game id");
  }
  if (!Array.isArray(jobs) || jobs.length === 0) throw invalid("no files");
  if (request.assets !== undefined) {
    const problem = assetsProblem(request.assets);
    if (problem) throw invalid(`the custom images: ${problem}`);
  }
  if (request.reveal !== undefined && typeof request.reveal !== "boolean") {
    throw invalid("reveal must be true or false");
  }
  for (const job of jobs) {
    if (
      job.format !== "pdf" ||
      !plainName(job.path) ||
      typeof job.doc?.route !== "string" ||
      !job.doc.route.startsWith("/games/")
    ) {
      throw invalid("a file is not valid");
    }
  }
};

const percent = (done, total) => Math.floor((done / total) * 100);

export const createExportService = ({
  dialogs,
  openPool,
  createSink,
  show,
  assetsOf,
  concurrency = 1,
  pageOptions = {},
}) => {
  const active = new Map();

  // Where the files go: the folder of the game in the chosen folder, like the
  // CLI
  const destination = async (request) => {
    const { jobs, out } = request;
    const folder = out || (await dialogs.chooseFolder("Select directory"));
    return folder && { out: gameFolder(folder, request.id), jobs };
  };

  const run = async (owner, request, ui) => {
    // A game with a folder of images gets those, whatever the page sent
    const own =
      request && typeof request === "object" ? assetsOf?.(request) : undefined;
    validateRequest(
      own === undefined ? request : { ...request, assets: undefined },
    );
    if (active.has(owner)) throw new Error("An export is already running");

    const controller = new AbortController();
    const { signal } = controller;
    active.set(owner, controller);

    try {
      const where = await destination(request);
      if (!where || signal.aborted) {
        return { done: 0, total: 0, failed: [], cancelled: true };
      }

      const { out, jobs } = where;
      const sink = createSink(out);
      const written = [];
      const write = (relPath, bytes) => {
        sink.write(relPath, bytes);
        written.push(relPath);
      };
      const failed = [];

      const pool = openPool({
        id: request.id,
        game: request.game,
        config: request.config,
        assets: own === undefined ? request.assets : own,
      });
      // Closing the pool closes the windows, and a capture in progress ends
      // at once without waiting for what a closed window would answer
      const stopped = new Promise((_, reject) =>
        signal.addEventListener(
          "abort",
          () => {
            pool.close();
            reject(new Error("Export cancelled"));
          },
          { once: true },
        ),
      );
      stopped.catch(() => {});
      const page = createPageCapture({ pool, ...pageOptions });

      let result;
      try {
        result = await runExport({
          jobs,
          capture: (job) => Promise.race([page(job), stopped]),
          sink: { write },
          concurrency,
          signal,
          onProgress: ({ type, done, total, name, error }) => {
            if (type === "doc") {
              ui.progress(
                "Game Exporting",
                `${done}/${total} - ${name}`,
                percent(done, total),
              );
            } else if (type === "fail" && !signal.aborted) {
              failed.push({ path: name, message: error.message });
            }
          },
        });
      } finally {
        await pool.close();
      }

      const { done, total, cancelled } = result;
      if (cancelled) {
        ui.alert(
          "Export Cancelled",
          `Exported ${done} of ${total} files to ${out}`,
          "warning",
        );
      } else if (failed.length > 0) {
        ui.alert(
          "Export Failed",
          `${failed.length} of ${total} files failed, ${failed[0].path}: ${failed[0].message}`,
          "error",
        );
      } else {
        ui.alert(
          "Game Exported",
          `Exported ${done} files to ${out}`,
          "success",
        );
      }
      if (request.reveal === true && written.length > 0 && !cancelled) {
        show(out, written.at(-1));
      }

      return { done, total, failed, cancelled, out };
    } finally {
      active.delete(owner);
    }
  };

  return {
    run,
    // Stops the export of an owner, no new file is started and the windows close
    cancel: (owner) => active.get(owner)?.abort(),
    cancelAll: () => active.forEach((controller) => controller.abort()),
    isRunning: (owner) => active.has(owner),
  };
};
