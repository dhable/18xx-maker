// A game with a title only: no map. No bundled game is this bare anymore,
// so tests of the pages that need such a game add it to the data index with
//
//   vi.mock("@/data/games", async (importOriginal) => {
//     const { withBareGame } = await import("@tests/support/bare.js");
//     return { default: withBareGame((await importOriginal()).default) };
//   });
const bareGame = {
  meta: { id: "Bare", slug: "Bare", type: "bundled" },
  info: { title: "Bare" },
};

export const withBareGame = (games) => ({ ...games, Bare: bareGame });
