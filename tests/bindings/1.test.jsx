import { screen } from "@testing-library/react";

import { renderApp } from "@tests/support/helpers.jsx";

describe("bindings", () => {
  it.for([
    ["m", "docs-index"],
    ["l", "games"],
  ])("pressing %s brings you to %s", async ([key, id]) => {
    const { user } = renderApp();

    await user.keyboard(key);
    expect(screen.getByTestId(id)).toBeInTheDocument();
  });

  it.for(["a", "c", "t", "p"])(
    "pressing %s outside a game does nothing, its page is gone",
    async (key) => {
      const { user, router } = renderApp();
      await screen.findByTestId("home");

      await user.keyboard(key);
      expect(router.state.location.pathname).toBe("/");
    },
  );
});
