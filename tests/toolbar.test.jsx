import { screen, waitFor, within } from "@testing-library/react";

import { renderApp } from "@tests/support/helpers.jsx";

vi.mock("@/data/games", async (importOriginal) => {
  const { withBareGame } = await import("@tests/support/bare.js");
  return { default: withBareGame((await importOriginal()).default) };
});

describe("toolbar", () => {
  it("shows nothing for a section that does not exist", async () => {
    renderApp("/games/18Test/nonsense");

    // No crash, and none of the game controls
    await screen.findByTestId("game-18Test-nonsense").catch(() => null);
    expect(
      screen.queryByRole("combobox", { name: "Game Section" }),
    ).not.toBeInTheDocument();
  });

  it("labels the toolbar buttons with visible text", async () => {
    renderApp("/games/18Test/map");
    await screen.findByTestId("game-18Test-map");

    expect(screen.getByRole("link", { name: "Game Info" })).toHaveTextContent(
      "Game Info",
    );
    expect(screen.getByRole("button", { name: "Config" })).toHaveTextContent(
      "Config",
    );
    expect(screen.getByRole("button", { name: "Print" })).toHaveTextContent(
      "Print",
    );
  });

  it("never squishes toolbar controls, whatever the language", async () => {
    renderApp("/games/18Test/map");
    await screen.findByTestId("game-18Test-map");

    [
      screen.getByRole("link", { name: "Game Info" }),
      screen.getByRole("button", { name: "Config" }),
      screen.getByRole("button", { name: "Print" }),
      screen.getByRole("combobox", { name: "Game Section" }),
    ].forEach((el) => {
      expect(el).toHaveClass("shrink-0");
    });
  });
});

describe("game config icon", () => {
  const icon = () => screen.queryByTestId("game-config-ignored");

  it("shows when the game has a config that is off, and opens the data section", async () => {
    const { user, router } = renderApp(
      "/games/18Test/map?edit=true&editSection=json",
    );
    await screen.findByTestId("game-18Test-map");

    expect(icon()).toHaveAccessibleName("Game config off");
    await user.click(icon());
    await waitFor(() =>
      expect(router.state.location.search).toContain("section=data"),
    );
    expect(router.state.location.search).toContain("config=true");
    expect(router.state.location.search).not.toContain("edit");
    expect(
      await screen.findByRole("checkbox", { name: "Allow game config" }),
    ).not.toBeChecked();
  });

  it("is hidden when the game config is allowed", async () => {
    renderApp("/games/18Test/map", { config: { allowGameConfig: true } });
    await screen.findByTestId("game-18Test-map");
    expect(icon()).not.toBeInTheDocument();
  });
});

describe("edit link", () => {
  it("starts at the map when the game has one", async () => {
    renderApp("/games/18Test");
    const page = await screen.findByTestId("game-18Test");
    const link = within(page).getByRole("link", { name: "Edit Game" });
    expect(link).toHaveAttribute("href", "/games/18Test/map");
  });

  it("starts at the map when the game has none too", async () => {
    renderApp("/games/Bare");
    const page = await screen.findByTestId("game-Bare");
    const link = within(page).getByRole("link", { name: "Edit Game" });
    expect(link).toHaveAttribute("href", "/games/Bare/map");
  });
});
