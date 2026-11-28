import { screen, within } from "@testing-library/react";

import { renderApp } from "@tests/support/helpers.jsx";

describe("docs on this page", () => {
  it("links the h2 and h3 headings of the page", async () => {
    renderApp("/docs/games/exports");
    const toc = await screen.findByRole("navigation", {
      name: "On this page",
    });

    const links = within(toc).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(
      expect.arrayContaining(["Options", "Which value wins"]),
    );
    expect(within(toc).getByRole("link", { name: "Options" })).toHaveAttribute(
      "href",
      "/docs/games/exports#options",
    );
    // the page title is not in the list, and nor is a # anchor
    expect(within(toc).queryByText("Export Options")).not.toBeInTheDocument();
    expect(links.every((link) => !link.textContent.startsWith("#"))).toBe(true);
  });

  it("marks the section being read", async () => {
    renderApp("/docs/games/exports#which-value-wins");
    const toc = await screen.findByRole("navigation", {
      name: "On this page",
    });

    // The section follows the scroll: an observer of the headings sets it,
    // outside of any act, like in the browser
    const act = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      await expect
        .poll(() =>
          within(toc)
            .getByRole("link", { name: "Which value wins" })
            .getAttribute("aria-current"),
        )
        .toBe("location");
    } finally {
      globalThis.IS_REACT_ACT_ENVIRONMENT = act;
    }
  });
});
