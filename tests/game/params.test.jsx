import { screen } from "@testing-library/react";

import { renderApp } from "@tests/support/helpers.jsx";

describe("game params", () => {
  it("can use boolean and int params", async () => {
    renderApp("/games/18Test/map?paginated=true&variation=0");
    expect(
      await screen.findByTestId("game-18Test-map-paginated"),
    ).toBeInTheDocument();
  });
});
