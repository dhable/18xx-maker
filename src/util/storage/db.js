import { assoc, compose } from "ramda";

export const GAME_DIRECTORY_STORE = "game_directory_handles";
export const GAME_FILE_STORE = "game_file_handles";
// The custom images of a game, one record per image, which version 3 added
// and version 4 removed: nothing draws them any more
export const GAME_ASSET_STORE = "game_assets";
export const NAME = "18xx-maker";
export const VERSION = 4;

export const migrateSummary = (summary) => {
  if (!summary.version) {
    // Unversioned summary, this means prior to our first migration. We need to
    // generate a UUID as the id and then remove the slug and add a version
    const id = crypto.randomUUID();
    return compose(
      (summary) => assoc("id", id, summary),
      assoc("version", 1),
      assoc("slug", `system:${id}`),
    )(summary);
  }

  return summary;
};

// Brings a database of an older version up to date. Each step only looks at
// the version it comes from, so any old version ends at the current one.
export const upgrade = (db, transaction, oldVersion) => {
  if (oldVersion < 1) {
    // New DB
    db.createObjectStore(GAME_DIRECTORY_STORE, { keyPath: "id" });
    db.createObjectStore(GAME_FILE_STORE, { keyPath: "id" });
  }

  if (oldVersion < 2) {
    // Upgrading from 1 (a new DB has nothing to migrate)
    const store = transaction.objectStore(GAME_FILE_STORE);
    store.openCursor().onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        cursor.update(migrateSummary(cursor.value));
        cursor.continue();
      }
    };
  }

  // Version 3 added the store of the custom images. A database of version 3
  // drops it with the images in it, an older one never gets it.
  if (oldVersion < 4 && db.objectStoreNames.contains(GAME_ASSET_STORE)) {
    db.deleteObjectStore(GAME_ASSET_STORE);
  }
};

// Opens the database. A connection gives way when another tab upgrades the
// database (onversionchange), and an open that another tab's older connection
// holds up (blocked) is an error instead of a wait with no end.
export const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    let failed = false;

    request.onerror = () => {
      reject(request.error);
    };

    request.onblocked = () => {
      failed = true;
      reject(new Error("The database is in use by another tab"));
    };

    request.onsuccess = () => {
      const db = request.result;
      if (failed) {
        // The open finished after it was given up on
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      upgrade(request.result, request.transaction, event.oldVersion);
    };
  });
};
