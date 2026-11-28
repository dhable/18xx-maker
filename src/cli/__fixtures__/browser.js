import { vi } from "vitest";

// A fake Playwright browser for the tests of the commands: the pages answer
// like a page of the site in render mode that is ready, and the DevTools
// session answers like Chromium. What was sent to it is in session.send.
export const createFakeBrowser = () => {
  const answers = {
    "Page.printToPDF": () => ({ stream: "stream" }),
    "IO.read": () => ({ data: btoa("pdf"), base64Encoded: true, eof: true }),
  };
  const failures = [];
  const session = {
    send: vi.fn(async (method, params) => {
      const at = failures.findIndex((failure) => failure.method === method);
      if (at >= 0) throw failures.splice(at, 1)[0].error;
      return (answers[method] || (() => ({})))(params);
    }),
    // The next command of this name fails
    failOnce: (method, error) => failures.push({ method, error }),
  };
  const page = {
    addInitScript: vi.fn(),
    goto: vi.fn(),
    waitForFunction: vi.fn(),
    // The render state of the page
    evaluate: vi.fn(async () => "ready"),
    close: vi.fn(async () => {}),
    context: () => ({ newCDPSession: async () => session }),
  };
  const browser = { newPage: vi.fn(async () => page), close: vi.fn() };
  const server = { close: vi.fn(), address: () => ({ port: 1234 }) };

  return { page, session, browser, server };
};
