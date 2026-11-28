import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { page } from "vitest/browser";

import Markdown from "@/components/docs/Markdown";

import { renderApp } from "@tests/support/helpers.jsx";
import { MemoryRouter } from "@tests/support/memoryRouter.jsx";

// The map svg has no role to query by
const editorSvg = () =>
  // eslint-disable-next-line testing-library/no-node-access
  document.querySelector("#editor svg.printElement");

const viewBox = () =>
  editorSvg().getAttribute("viewBox").split(" ").map(Number);

// The desktop sidebar, the mobile one is a sheet
const desktopSidebar = () =>
  // eslint-disable-next-line testing-library/no-node-access
  document.querySelector("[data-collapsible]");

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("print button", () => {
  it("prints the page", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const { user } = renderApp("/games/18Test/map");
    await screen.findByTestId("game-18Test-map");

    await user.click(screen.getByRole("button", { name: "Print" }));

    expect(print).toHaveBeenCalledTimes(1);
  });

  it("is not shown with ?print=true", async () => {
    renderApp("/games/18Test/map?print=true");
    await screen.findByTestId("game-18Test-map");

    expect(
      screen.queryByRole("button", { name: "Print" }),
    ).not.toBeInTheDocument();
  });
});

describe("svg editor", () => {
  const open = async () => {
    const { user } = renderApp("/games/18Test/map");
    await screen.findByTestId("game-18Test-map");
    // The map starts below the toolbar, not at the top of the window
    const [x, y, width, height] = viewBox();
    expect(y).toBeLessThan(0);
    return { user, x, y, width, height };
  };

  it("pans the view while dragging with the primary button", async () => {
    const { x: x0, y: y0, width, height } = await open();
    const svg = editorSvg();

    fireEvent.pointerDown(svg, { clientX: 100, clientY: 100, buttons: 1 });
    // Moving a tenth of the window moves the view a tenth of its size
    fireEvent.pointerMove(svg, { clientX: 228, clientY: 180, buttons: 1 });

    const [x, y, w, h] = viewBox();
    expect(x).toBeCloseTo(x0 - 0.1 * width);
    expect(y).toBeCloseTo(y0 - 0.1 * height);
    expect([w, h]).toEqual([width, height]);
  });

  it("does not pan when no button is held", async () => {
    const { x, y } = await open();
    const svg = editorSvg();

    fireEvent.pointerDown(svg, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(svg, { clientX: 300, clientY: 300, buttons: 0 });

    expect(viewBox().slice(0, 2)).toEqual([x, y]);
  });

  it("zooms around the center with the wheel", async () => {
    const { x: x0, y: y0, width, height } = await open();

    fireEvent.wheel(editorSvg(), { deltaY: 80 });

    const [x, y, w, h] = viewBox();
    expect(w).toBeCloseTo(1.1 * width);
    expect(h).toBeCloseTo(1.1 * height);
    expect(x).toBeCloseTo(x0 - 0.05 * width);
    expect(y).toBeCloseTo(y0 - 0.05 * height);
  });

  it("resets the view with v, but not with a modifier", async () => {
    const { user, x, y, width, height } = await open();
    fireEvent.wheel(editorSvg(), { deltaY: -400 });
    const zoomed = viewBox();
    expect(zoomed[2]).toBeCloseTo(0.5 * width);

    await user.keyboard("{Control>}v{/Control}");
    expect(viewBox()).toEqual(zoomed);

    await user.keyboard("v");
    expect(viewBox()).toEqual([x, y, width, height]);
  });

  it("follows the window size", async () => {
    await open();
    expect(editorSvg()).toHaveAttribute("width", "1280px");

    await page.viewport(1000, 700);

    await waitFor(() => expect(editorSvg()).toHaveAttribute("width", "1000px"));
    expect(editorSvg()).toHaveAttribute("height", "700px");
  });

  it("renders at the physical size while the browser prints", async () => {
    await open();

    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
    });
    // eslint-disable-next-line testing-library/no-node-access
    const printing = document.querySelector("svg.printElement");
    expect(printing).toHaveAttribute("width", expect.stringMatching(/in$/));
    expect(editorSvg()).toBeNull();

    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(editorSvg()).toHaveAttribute("width", "1280px");
  });
});

describe("desktop sidebar", () => {
  it("collapses and expands with ctrl+b, remembering it in the settings", async () => {
    const { user, store } = renderApp("/");
    expect(desktopSidebar()).toHaveAttribute("data-state", "expanded");

    await user.keyboard("{Control>}b{/Control}");
    expect(desktopSidebar()).toHaveAttribute("data-state", "collapsed");
    expect(store.getState().settings.sidebarOpen).toBe(false);
    expect(document.cookie).not.toContain("sidebar");

    await user.keyboard("{Meta>}b{/Meta}");
    expect(desktopSidebar()).toHaveAttribute("data-state", "expanded");
    expect(store.getState().settings.sidebarOpen).toBe(true);
  });

  it("starts collapsed when the settings say so", () => {
    renderApp("/", { settings: { sidebarOpen: false } });
    expect(desktopSidebar()).toHaveAttribute("data-state", "collapsed");
  });

  it("becomes a sheet when the window narrows", async () => {
    const { user } = renderApp("/");
    expect(desktopSidebar()).not.toBeNull();

    await page.viewport(414, 896);

    await waitFor(() => expect(desktopSidebar()).toBeNull());
    await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
    expect(
      await screen.findByRole("dialog", { name: "Sidebar" }),
    ).toBeInTheDocument();
  });
});

describe("unit inputs", () => {
  const open = async () => {
    const { user, store } = renderApp(
      "/games/18Test/map?config=true&section=layout",
    );
    const input = await screen.findByRole("textbox", { name: "Margin Size" });
    // eslint-disable-next-line testing-library/no-node-access
    const units = within(input.parentElement).getByRole("combobox");
    return { user, store, input, units };
  };

  it("shows and accepts values in millimeters", async () => {
    const { user, store, input, units } = await open();
    expect(input).toHaveValue("0.25");

    await user.click(units);
    await user.click(await screen.findByRole("option", { name: "mm" }));

    expect(units).toHaveTextContent("mm");
    expect(Number(input.value)).toBeCloseTo(6.35);

    await user.clear(input);
    await user.type(input, "25.4{Enter}");

    // 25.4mm is an inch, 100 units
    await waitFor(
      () => expect(store.getState().config.margin).toBeCloseTo(100),
      { timeout: 3000 },
    );
  });

  it("marks a value that is not a number and clears it once fixed", async () => {
    const { user, store, input } = await open();

    await user.tripleClick(input);
    await user.keyboard("x");

    expect(input).toHaveValue("x");
    expect(input).toHaveClass("border-error");
    expect(store.getState().config.margin).toBeUndefined();

    await user.tripleClick(input);
    await user.keyboard("2{Enter}");

    expect(input).not.toHaveClass("border-error");
    await waitFor(() => expect(store.getState().config.margin).toBe(200));
  });
});

describe("markdown", () => {
  const renderMarkdown = (source) =>
    render(
      <MemoryRouter>
        <Markdown>{source}</Markdown>
      </MemoryRouter>,
    );

  it("routes local links in the app and opens others in a new tab", () => {
    renderMarkdown(
      "[local](/games) [query](?page=2) [site](https://example.com) [relative](//example.com)",
    );

    for (const name of ["local", "query"]) {
      expect(screen.getByRole("link", { name })).not.toHaveAttribute("target");
    }
    expect(screen.getByRole("link", { name: "local" })).toHaveAttribute(
      "href",
      "/games",
    );
    for (const name of ["site", "relative"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "target",
        "_blank",
      );
    }
  });

  it("highlights fenced code and styles inline code", async () => {
    renderMarkdown('Use `pnpm`\n\n```json\n{ "a": 1 }\n```\n');

    expect(screen.getByText("pnpm")).toHaveClass("bg-accent");
    // The highlighter is loaded on demand and splits the code into tokens
    expect(
      await screen.findByText('"a"', {}, { timeout: 10_000 }),
    ).not.toHaveClass("bg-accent");
    // eslint-disable-next-line testing-library/no-node-access
    const block = document.querySelector(".shiki code");
    expect(block).toHaveTextContent('{ "a": 1 }');
  });

  it("hides site only containers in electron", () => {
    renderMarkdown("::: siteonly\nweb\n:::\n\n::: other\nboth\n:::\n");

    const hidden = (text) =>
      // eslint-disable-next-line testing-library/no-node-access
      screen.getByText(text).closest(".electron\\:hidden");
    expect(hidden("web")).not.toBeNull();
    expect(hidden("both")).toBeNull();
  });

  it("keeps absolute image paths on the site", async () => {
    renderApp("/docs/output/pdf");

    expect(
      (await screen.findAllByRole("img", { name: /export button/i }))[0],
    ).toHaveAttribute("src", "/images/export-button-light.png");
  });
});
