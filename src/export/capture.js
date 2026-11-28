// Captures a document from a page of the site with Chrome DevTools Protocol
// commands, the same ones in every browser adapter (Playwright in the CLI).
// An adapter is
//   send(method, params)  sends a command and returns its result
//   evaluate(expression)  evaluates a javascript expression in the page
// Plain JS: no Node APIs, no DOM.

const decode = (base64) =>
  Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

const concat = (parts) => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

// Rejects when a promise takes longer than ms
export const withTimeout = (promise, ms, message) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
};

const printToPdf = async ({ send }) => {
  const { stream } = await send("Page.printToPDF", {
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: false,
    scale: 1,
    transferMode: "ReturnAsStream",
  });

  const parts = [];
  for (;;) {
    const { data, base64Encoded, eof } = await send("IO.read", {
      handle: stream,
    });
    parts.push(base64Encoded ? decode(data) : new TextEncoder().encode(data));
    if (eof) break;
  }
  await send("IO.close", { handle: stream });
  return concat(parts);
};

// Captures a file of an export list ({ doc, format }, see exportJobs) from the
// page the adapter has open, and returns its bytes: the page printed, in print
// media, on the paper of its css. PDF is the only format.
export const capture = async (adapter, { format }) => {
  if (format !== "pdf") throw new Error(`Unknown format ${format}`);
  await adapter.send("Emulation.setEmulatedMedia", { media: "print" });
  return printToPdf(adapter);
};
