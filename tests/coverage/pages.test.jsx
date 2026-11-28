import { describe, expect, it } from "vitest";

import RoundTracker from "@/components/RoundTracker";

import { games } from "@/data";

import { all, attr, drawSvg } from "@tests/support/render.jsx";

describe("round tracker", () => {
  const rounds = games["18Test"].rounds;
  const positions = (svg) =>
    attr(svg, "g > g[transform^='translate']", "transform");

  it("lays row-reverse trackers out right to left", async () => {
    const svg = await drawSvg(
      <RoundTracker rounds={rounds} size={50} type="row-reverse" />,
    );
    // Cells are 70 wide so the first round is last
    expect(positions(svg)).toEqual([
      "translate(245 42.5)",
      "translate(175 42.5)",
      "translate(105 42.5)",
      "translate(35 42.5)",
    ]);
  });

  it("lays col trackers out top to bottom", async () => {
    const svg = await drawSvg(
      <RoundTracker rounds={rounds} size={50} type="col" />,
    );
    expect(positions(svg)).toEqual([
      "translate(35 42.5)",
      "translate(35 127.5)",
      "translate(35 212.5)",
      "translate(35 297.5)",
    ]);
    // Arrows join each round to the next
    expect(all(svg, "line")).toHaveLength(3);
  });

  it("lays col-reverse trackers out bottom to top", async () => {
    const svg = await drawSvg(
      <RoundTracker rounds={rounds} size={50} type="col-reverse" />,
    );
    expect(positions(svg)[0]).toBe("translate(35 297.5)");
  });

  it("lays round trackers out in a rotated circle", async () => {
    const svg = await drawSvg(
      <RoundTracker rounds={rounds} size={50} type="round" rotation={90} />,
    );
    const [x, y] = /translate\(([^ ]+) ([^)]+)\)/
      .exec(positions(svg)[0])
      .slice(1)
      .map(Number);
    // Rotated a quarter turn the first round is on the right
    expect(x).toBeCloseTo(75, 5);
    expect(y).toBeCloseTo(0, 5);
    // Round trackers loop, so every round gets an arrow
    expect(all(svg, "line")).toHaveLength(4);
  });

  it("stacks unknown tracker types", async () => {
    const svg = await drawSvg(
      <RoundTracker
        rounds={[{ name: "A" }, { name: "B", small: true }]}
        size={60}
        type="pile"
      />,
    );
    expect(positions(svg)).toEqual(["translate(0 0)", "translate(0 0)"]);
    // Small rounds are a third of the size instead of half
    const outlines = all(svg, "circle[fill='none']");
    expect(outlines.map((c) => c.getAttribute("r"))).toEqual(["30", "20"]);
  });
});
