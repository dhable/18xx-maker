import { expect, test } from "@playwright/test";

test("the app nav reaches the games list and the docs", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("home")).toBeVisible();

  await page.getByRole("link", { name: "Load Games" }).click();
  await expect(page).toHaveURL(/\/games\/?$/);
  await expect(page.getByTestId("games")).toBeVisible();

  await page.getByRole("link", { name: "Using 18xx Maker" }).click();
  await expect(page).toHaveURL(/\/docs\/?$/);
  await expect(page.locator("[data-testid^='docs-']")).toBeVisible();

  await page.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("home")).toBeVisible();
});

test.describe("bundled games", () => {
  test("opens 18Test from the games list and its map", async ({ page }) => {
    await page.goto("/games/");
    await page
      .getByTestId("games")
      .getByRole("link", { name: "18Test", exact: true })
      .click();
    await expect(page).toHaveURL(/\/games\/18Test$/);
    await expect(page.getByTestId("game-18Test")).toBeVisible();

    await page
      .getByTestId("game-18Test")
      .getByRole("link", { name: "Open Map" })
      .click();
    await expect(page).toHaveURL(/\/games\/18Test\/map$/);
    await expect(page.getByTestId("game-18Test-map")).toBeVisible();

    // The toolbar's back link returns to the game info page
    await page.getByRole("link", { name: "Game Info" }).click();
    await expect(page).toHaveURL(/\/games\/18Test$/);
    await expect(page.getByTestId("game-18Test")).toBeVisible();
  });

  test("a deep link loads on a fresh visit (spa fallback)", async ({
    page,
  }) => {
    await page.goto("/games/18Test/map");
    await expect(page.getByTestId("game-18Test-map")).toBeVisible();
    // Current section is shown in the toolbar
    await expect(
      page.getByRole("combobox", { name: "Game Section" }),
    ).toHaveText("1:Map");
  });

  test("shows the game info page", async ({ page }) => {
    await page.goto("/games/18Test");
    await expect(page.getByTestId("game-18Test")).toBeVisible();
    await expect(page.getByRole("heading", { name: "18Test" })).toBeVisible();
  });
});

// The "#" anchor of a heading hangs left of the text, as wide as the heading scales it, and must stay
// inside the scrolling content area instead of being clipped by it
for (const width of [1280, 375]) {
  test(`heading anchors are not clipped by the content area at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/docs/games/exports");
    const heading = page.locator("[data-testid^='docs-'] h2").first();
    await heading.hover();
    const anchor = heading.locator("a").first();
    await expect(anchor).toBeVisible();
    const box = await anchor.boundingBox();
    const inset = await page.locator("main").boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(inset.x);
  });
}
