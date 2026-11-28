import { capture, withTimeout } from "./capture.js";

// An adapter that records what it was sent
const adapter = ({ reads = [btoa("pdf")] } = {}) => {
  const calls = [];
  return {
    calls,
    names: () => calls.map(([method]) => method),
    send: async (method, params) => {
      calls.push([method, params]);
      if (method === "Page.printToPDF") return { stream: "s" };
      if (method === "IO.read") {
        const data = reads.shift();
        return { data, base64Encoded: true, eof: reads.length === 0 };
      }
      return {};
    },
    evaluate: async () => undefined,
  };
};

const doc = (capture) => ({ capture });
const text = (bytes) => new TextDecoder().decode(bytes);

describe("pdf", () => {
  it("prints on the paper of the page, in print media", async () => {
    const a = adapter();

    const bytes = await capture(a, { format: "pdf", doc: doc(null) });

    expect(text(bytes)).toBe("pdf");
    expect(a.calls).toEqual([
      ["Emulation.setEmulatedMedia", { media: "print" }],
      [
        "Page.printToPDF",
        {
          preferCSSPageSize: true,
          printBackground: true,
          displayHeaderFooter: false,
          scale: 1,
          transferMode: "ReturnAsStream",
        },
      ],
      ["IO.read", { handle: "s" }],
      ["IO.close", { handle: "s" }],
    ]);
  });

  it("reads the stream until its end", async () => {
    const a = adapter({ reads: [btoa("one "), btoa("two "), btoa("three")] });

    const bytes = await capture(a, { format: "pdf", doc: doc(null) });

    expect(text(bytes)).toBe("one two three");
    expect(a.names().filter((name) => name === "IO.read")).toHaveLength(3);
  });

  it("has no other format", async () => {
    await expect(
      capture(adapter(), { format: "png", doc: doc(null) }),
    ).rejects.toThrow("Unknown format png");
  });
});

describe("withTimeout", () => {
  it("rejects when it takes too long", async () => {
    await expect(
      withTimeout(new Promise(() => {}), 10, "Timed out"),
    ).rejects.toThrow("Timed out");
  });

  it("is the result when it is in time", async () => {
    await expect(withTimeout(Promise.resolve(5), 1000, "x")).resolves.toBe(5);
  });
});
