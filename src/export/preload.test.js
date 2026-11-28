import { createApi } from "../../electron/preload/api.js";

const fakeIpc = () => ({
  sendSync: vi.fn(() => ({ id: "18Test" })),
  invoke: vi.fn(),
  send: vi.fn(),
  on: vi.fn(),
});

describe("the preload api", () => {
  it("gives the app every call", () => {
    const api = createApi({
      ipcRenderer: fakeIpc(),
      webUtils: {},
      argv: [],
    });

    expect(api.export).toBeTypeOf("function");
    expect(api.chooseExportFolder).toBeTypeOf("function");
    expect(api.deleteGame).toBeTypeOf("function");
    expect(api.renderInput).toBeUndefined();
    expect(api.newGame).toBeTypeOf("function");
    // Games are written in their file outside the app
    expect(api.saveGame).toBeUndefined();
    expect(api.saveGameAs).toBeUndefined();
    expect(api.onSave).toBeUndefined();
    expect(api.addAsset).toBeUndefined();
  });

  it("calls back with the key of a menu item", () => {
    const ipc = fakeIpc();
    const api = createApi({ ipcRenderer: ipc, webUtils: {}, argv: [] });
    const callback = vi.fn();

    api.onMenu(callback);
    expect(ipc.on).toHaveBeenCalledWith("menu", expect.any(Function));
    ipc.on.mock.calls[0][1]({}, "j");
    expect(callback).toHaveBeenCalledWith("j");
  });

  it("asks the main process for a new game with a title only", async () => {
    const ipc = fakeIpc();
    ipc.invoke.mockResolvedValue("electron:abc");
    const api = createApi({ ipcRenderer: ipc, webUtils: {}, argv: [] });

    expect(await api.newGame("My Game")).toBe("electron:abc");
    expect(ipc.invoke).toHaveBeenCalledWith("newGame", "My Game");
  });

  it("tells the page why a game did not load, by a code", async () => {
    const ipc = fakeIpc();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const api = createApi({ ipcRenderer: ipc, webUtils: {}, argv: [] });

    ipc.invoke.mockRejectedValueOnce(
      new Error(
        "Error invoking remote method 'loadGame': Error: game-load:invalid",
      ),
    );
    await expect(api.loadGame("abc")).rejects.toMatchObject({
      code: "invalid",
    });
    ipc.invoke.mockRejectedValueOnce(new Error("something else"));
    const other = await api.loadGame("abc").catch((e) => e);
    expect(other.code).toBeUndefined();
    expect(other.message).toContain("abc");
  });

  it("gives a capture window only the input of its export", () => {
    const ipc = fakeIpc();
    const api = createApi({
      ipcRenderer: ipc,
      webUtils: {},
      argv: ["electron", "--render-input=abc"],
    });

    expect(api).toEqual({ renderInput: { id: "18Test" } });
    expect(api.saveGame).toBeUndefined();
    expect(api.newGame).toBeUndefined();
    expect(api.saveGameAs).toBeUndefined();
    expect(api.onMenu).toBeUndefined();
    // Nothing that reads or writes the images of a game
    expect(api.addAsset).toBeUndefined();
    expect(api.loadAssets).toBeUndefined();
    expect(api.onAssets).toBeUndefined();
    expect(ipc.sendSync).toHaveBeenCalledWith("getRenderInput", "abc");
  });

  it("loads the images of a game and calls back when they change", async () => {
    const ipc = fakeIpc();
    ipc.invoke.mockResolvedValue({ icons: {}, logos: {}, trains: {} });
    const api = createApi({ ipcRenderer: ipc, webUtils: {}, argv: [] });
    const callback = vi.fn();

    expect(await api.loadAssets("abc")).toEqual({
      icons: {},
      logos: {},
      trains: {},
    });
    expect(ipc.invoke).toHaveBeenCalledWith("loadAssets", "abc");

    api.onAssets(callback);
    expect(ipc.on).toHaveBeenCalledWith("assets", expect.any(Function));
    ipc.on.mock.calls[0][1]({}, "abc", { icons: { a: "<svg/>" } });
    expect(callback).toHaveBeenCalledWith("abc", { icons: { a: "<svg/>" } });
  });
});
