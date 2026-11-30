import {
  GAME_ASSET_STORE,
  GAME_DIRECTORY_STORE,
  GAME_FILE_STORE,
  VERSION,
  upgrade,
} from "@/util/storage/db";

// A database of the given version as an older app made it
const openAt = (name, version, onUpgrade) =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) =>
      onUpgrade(request.result, request.transaction, event.oldVersion);
  });

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const names = (db) => Array.from(db.objectStoreNames).sort();
const dbName = () => `test-${crypto.randomUUID()}`;
const put = (db, store, value) =>
  done(db.transaction([store], "readwrite").objectStore(store).put(value));
const get = (db, store, key) =>
  done(db.transaction([store]).objectStore(store).get(key));

// The stores of a database of version 3, the release that kept the custom
// images of a game
const v3 = (db) => {
  db.createObjectStore(GAME_DIRECTORY_STORE, { keyPath: "id" });
  db.createObjectStore(GAME_FILE_STORE, { keyPath: "id" });
  db.createObjectStore(GAME_ASSET_STORE, { keyPath: ["slug", "kind", "name"] });
};

const summary = { id: "a", version: 1, slug: "system:a", title: "A" };

describe("the database upgrade", () => {
  it("is at version 4", () => {
    expect(VERSION).toBe(4);
  });

  it("creates the game stores and no image store in a new database", async () => {
    const db = await openAt(dbName(), VERSION, upgrade);
    expect(names(db)).toEqual([GAME_DIRECTORY_STORE, GAME_FILE_STORE]);
    db.close();
  });

  it("drops the images of version 3 and keeps the games", async () => {
    const name = dbName();
    const old = await openAt(name, 3, (db) => v3(db));
    await put(old, GAME_FILE_STORE, summary);
    await put(old, GAME_DIRECTORY_STORE, { id: "dir" });
    await put(old, GAME_ASSET_STORE, {
      slug: "system:a",
      kind: "icons",
      name: "star",
      value: "<svg/>",
    });
    old.close();

    const db = await openAt(name, VERSION, upgrade);
    expect(names(db)).toEqual([GAME_DIRECTORY_STORE, GAME_FILE_STORE]);
    expect(await get(db, GAME_FILE_STORE, "a")).toEqual(summary);
    expect(await get(db, GAME_DIRECTORY_STORE, "dir")).toEqual({ id: "dir" });
    db.close();
  });

  it("keeps the games of version 1 and never adds the image store", async () => {
    const name = dbName();
    const old = await openAt(name, 1, (db) => {
      db.createObjectStore(GAME_DIRECTORY_STORE, { keyPath: "id" });
      db.createObjectStore(GAME_FILE_STORE, { keyPath: "id" });
    });
    await put(old, GAME_FILE_STORE, summary);
    old.close();

    const db = await openAt(name, VERSION, upgrade);
    expect(names(db)).toEqual([GAME_DIRECTORY_STORE, GAME_FILE_STORE]);
    expect(await get(db, GAME_FILE_STORE, "a")).toEqual(summary);
    db.close();
  });
});
