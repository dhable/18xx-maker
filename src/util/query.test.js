import {
  openConfigSearch,
  searchString,
  togglePanelSearch,
} from "@/util/query";

describe("togglePanelSearch", () => {
  it("opens the panel and drops the section of the last one", () => {
    expect(togglePanelSearch("?section=data&paginated=true", "config")).toBe(
      "paginated=true&config=true",
    );
  });

  it("closes the panel and keeps the rest", () => {
    expect(
      togglePanelSearch("?config=true&section=data&paginated=true", "config"),
    ).toBe("section=data&paginated=true");
  });
});

describe("openConfigSearch", () => {
  it("opens the closed panel on the section", () => {
    expect(openConfigSearch("", "data")).toBe("config=true&section=data");
  });

  it("goes to the section when the panel is open on another", () => {
    expect(
      openConfigSearch("?config=true&section=colors&variation=1", "data"),
    ).toBe("config=true&section=data&variation=1");
  });
});

describe("searchString", () => {
  it("keeps commas as they are in the search", () => {
    expect(searchString(new URLSearchParams("a=1,2&b=3"))).toBe("a=1,2&b=3");
  });
});
