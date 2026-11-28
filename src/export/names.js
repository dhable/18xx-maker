import { titleToFilename } from "../util/index.js";

// A part of a file name that is safe on every file system: no path
// separators, reserved characters or leading dots
export const safeName = (name) =>
  String(name)
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/^\.+/, "_");

// The file name of a document: the slugged game title, the document's own
// name and the extension: shikoku-1889-map-paginated.pdf
export const fileName = (game, doc, format) =>
  `${titleToFilename(game.info.title)}-${doc.basename}.${format}`;

// Every file to write for a list of documents: a pdf of each, with the path
// relative to the output folder
export const exportJobs = (game, docs) =>
  docs.map((doc) => ({ doc, format: "pdf", path: fileName(game, doc, "pdf") }));

// The files go in a pdf folder in the folder of the game: pdf/<file>
export const formatFolder = (jobs) =>
  jobs.map((job) => ({ ...job, path: `${job.format}/${job.path}` }));

// The path and query of a document on the site, "/games/1889/map?paginated=true"
export const docPath = (doc) => {
  const query = new URLSearchParams(doc.query).toString();
  return query ? `${doc.route}?${query}` : doc.route;
};
