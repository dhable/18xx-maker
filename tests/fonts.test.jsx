import { screen, within } from "@testing-library/react";

import { games } from "@/data";

import { renderApp } from "@tests/support/helpers.jsx";

const fonts = {
  families: { fancy: "Georgia, serif" },
  roles: {
    title: { family: "fancy", weight: "normal" },
  },
};

describe("central fonts", () => {
  it("sets the font of the names from the title role", async () => {
    renderApp("/games/18Test/map", { config: { fonts } });
    const map = await screen.findByTestId("game-18Test-map");
    const name = within(map).getAllByText("Montreal")[0];
    expect(name).toHaveAttribute("font-family", "Georgia, serif");
    expect(name).toHaveAttribute("font-weight", "normal");
  });

  describe("fields of the game", () => {
    const game = games["18Test"];
    let info;

    beforeEach(() => {
      info = game.info;
    });

    afterEach(() => {
      game.info = info;
    });

    it("wins over the title role on the names", async () => {
      game.info = {
        ...info,
        nameFontFamily: "monospace",
        nameFontWeight: "900",
      };
      renderApp("/games/18Test/map", { config: { fonts } });
      const map = await screen.findByTestId("game-18Test-map");
      const name = within(map).getAllByText("Montreal")[0];
      expect(name).toHaveAttribute("font-family", "monospace");
      expect(name).toHaveAttribute("font-weight", "900");
    });
  });

  it("changes nothing without fonts", async () => {
    renderApp("/games/18Test/map");
    const map = await screen.findByTestId("game-18Test-map");
    const name = within(map).getAllByText("Montreal")[0];
    expect(name).toHaveAttribute("font-family", "sans-serif");
    expect(name).toHaveAttribute("font-weight", "bold");
  });
});
