import { screen } from "@testing-library/react";

import "@/styles/shell.css";
import "@/styles/page-elements.css";
import "@/styles/market.css";
import "@/styles/cutlines.css";
import "@/styles/footer.css";
import "@/styles/print-pages.css";

import { games } from "@/data";

import { renderApp } from "@tests/support/helpers.jsx";

const viewportChildren = () =>
  // eslint-disable-next-line testing-library/no-node-access
  document.getElementById("viewport-children");

// The sizes (in inches) of the first @page rule of the document
const pageRule = () => {
  // eslint-disable-next-line testing-library/no-node-access
  const css = [...document.querySelectorAll("style")]
    .map((style) => style.textContent)
    .find((text) => text.includes("@page"));
  const size = css.match(/size:\s*([\d.]+)in\s+([\d.]+)in/);
  return { css, width: Number(size[1]), height: Number(size[2]) };
};

describe("print scale", () => {
  it("leaves the pages alone at 100", async () => {
    renderApp("/games/18Test/map?print=true");
    const root = await screen.findByTestId("game-18Test-map");

    expect(viewportChildren()).not.toHaveAttribute("data-print-scale");
    expect(viewportChildren().style.getPropertyValue("--print-scale")).toBe("");
    expect(getComputedStyle(root).zoom).toBe("1");
  });

  it("scales the size of the page of a map, not its margins", async () => {
    const view = renderApp("/games/18Test/map?print=true");
    await screen.findByTestId("game-18Test-map");
    const real = pageRule();
    view.unmount();

    renderApp("/games/18Test/map?print=true&config.printScale=110");
    await screen.findByTestId("game-18Test-map");
    const scaled = pageRule();
    // The content grows, the 0.25in margins on each side do not
    expect(scaled.width).toBeCloseTo((real.width - 0.5) * 1.1 + 0.5, 3);
    expect(scaled.height).toBeCloseTo((real.height - 0.5) * 1.1 + 0.5, 3);
    expect(scaled.css).toContain("margin: 0.25in 0.25in 0.25in 0.25in");
  });

  it("is not set by the config of a game", async () => {
    renderApp("/games/18Test/map?print=true", {
      game: { ...games["18Test"], config: { printScale: 50 } },
    });
    await screen.findByTestId("game-18Test-map");
    expect(viewportChildren()).not.toHaveAttribute("data-print-scale");
  });

  it("is a setting in the stored config", async () => {
    renderApp("/games/18Test/map?print=true", { config: { printScale: 90 } });
    const root = await screen.findByTestId("game-18Test-map");
    expect(getComputedStyle(root).zoom).toBe("0.9");
  });
});
