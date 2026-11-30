// The files of a drop, read before the handler returns (the items of a drop
// are gone after it): { file, directory } for each, the file undefined when
// the item has none
export const captureFiles = (dataTransfer) => {
  const found = [];
  const items = Array.from(dataTransfer?.items ?? []);
  if (items.length) {
    for (const item of items) {
      if (item.kind !== "file") continue;
      let file;
      let directory = false;
      try {
        file = item.getAsFile();
      } catch {
        // No file behind the item
      }
      try {
        directory = !!item.webkitGetAsEntry?.()?.isDirectory;
      } catch {
        // No entry
      }
      found.push({ file: file ?? undefined, directory });
    }
    return found;
  }
  return Array.from(dataTransfer?.files ?? []).map((file) => ({
    file,
    directory: false,
  }));
};

// The lower-cased extension of a file name without the dot ("A.JSON" is
// "json"), or "" for none
const extensionOf = (fileName) => {
  const match = /\.([^./\\]+)$/.exec(String(fileName ?? ""));
  return match ? match[1].toLowerCase() : "";
};

// A drop of one json file (or of something the browser hides the file of) is
// a game, or a config file
export const isGameDrop = (files) =>
  files.length === 0 ||
  (files.length === 1 &&
    !files[0].directory &&
    (!files[0].file || extensionOf(files[0].file.name) === "json"));
