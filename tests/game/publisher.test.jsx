import { screen, within } from "@testing-library/react";

import { renderApp } from "@tests/support/helpers.jsx";

vi.mock("@/data/games", async (importOriginal) => {
  const { withBareGame } = await import("@tests/support/bare.js");
  return { default: withBareGame((await importOriginal()).default) };
});

describe("game info publisher", () => {
  it("shows the publisher of the game file as text", async () => {
    renderApp("/games/18Test/");
    const row = await screen.findByTestId("game-publisher");
    expect(within(row).getByText("18xx-maker")).toBeInTheDocument();
    expect(within(row).queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows no publisher row for a game without one", async () => {
    renderApp("/games/Bare/");
    await screen.findByTestId("game-Bare");
    expect(screen.queryByTestId("game-publisher")).not.toBeInTheDocument();
  });

  it("shows no publisher row for a self published game", async () => {
    const game = {
      info: { title: "Mine", publisher: "self" },
      meta: { id: "m", type: "system", slug: "system:m" },
    };
    renderApp("/games/system:m/", {
      game,
      loadedGame: { slug: "system:m", title: "Mine", id: "m" },
    });
    await screen.findByTestId("game-system:m");
    expect(screen.queryByTestId("game-publisher")).not.toBeInTheDocument();
  });
});
