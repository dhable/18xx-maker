import { screen, within } from "@testing-library/react";

import { renderApp } from "@tests/support/helpers.jsx";

vi.mock("@/data/games", async (importOriginal) => {
  const { withBareGame } = await import("@tests/support/bare.js");
  return { default: withBareGame((await importOriginal()).default) };
});

describe("game info stats", () => {
  it("shows the map counts", async () => {
    renderApp("/games/18Test/");
    const stats = within(await screen.findByTestId("game-stats"));
    expect(stats.getByText("Statistics")).toBeInTheDocument();
    expect(stats.getByText("Map variations")).toBeInTheDocument();
    // 18Test has ten cities and five towns
    expect(stats.getByText("Cities")).toBeInTheDocument();
    expect(stats.getByText("10")).toBeInTheDocument();
    expect(stats.getByText("Towns")).toBeInTheDocument();
    expect(stats.getByText("5")).toBeInTheDocument();
    expect(stats.queryByText("Trains")).not.toBeInTheDocument();
  });

  it("has no statistics for a game without a map", async () => {
    renderApp("/games/Bare/");
    await screen.findByTestId("game-Bare");
    expect(screen.queryByTestId("game-stats")).not.toBeInTheDocument();
  });
});
