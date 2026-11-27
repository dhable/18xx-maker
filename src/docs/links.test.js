import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { slugify } from "@/util/headingIds";

const root = fileURLToPath(new URL(".", import.meta.url));

const files = (dir = "") =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : entry.name.endsWith(".en.md")
        ? [join(dir, entry.name).replaceAll("\\", "/")]
        : [],
  );

// A page is the path without the extension: "games/tiles"
const pages = files().map((f) => f.replace(/\.en\.md$/, ""));
const read = (page) =>
  readFileSync(join(root, `${page}.en.md`), "utf8").replaceAll("\r\n", "\n");

const withoutCode = (markdown) => markdown.replace(/^```[\s\S]*?^```/gm, "");

// Headings are numbered like rehypeHeadingIds does when a page repeats one
const anchors = (markdown) => {
  const seen = {};
  return [...withoutCode(markdown).matchAll(/^#{1,6} (.+)$/gm)].map((m) => {
    const base = slugify(m[1]) || "section";
    const count = seen[base] || 0;
    seen[base] = count + 1;
    return count ? `${base}-${count}` : base;
  });
};

const links = (markdown) =>
  [...withoutCode(markdown).matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map(
    (m) => m[1],
  );

describe("docs links", () => {
  it.each(pages)("%s links to existing pages and headings", (page) => {
    const broken = [];
    for (const link of links(read(page))) {
      let target;
      let hash;
      if (link.startsWith("#")) {
        target = page;
        hash = link.slice(1);
      } else {
        const match = link.match(
          /^\/docs(?:\/([^#?]*))?(?:\?[^#]*)?(?:#(.*))?$/,
        );
        if (!match) continue;
        target = (match[1] || "index").replace(/\/$/, "");
        hash = match[2];
      }

      const exists = existsSync(join(root, `${target}.en.md`));
      broken.push(...(exists ? [] : [link]));
      if (exists && hash) {
        const id = decodeURIComponent(hash);
        broken.push(...(anchors(read(target)).includes(id) ? [] : [link]));
      }
    }
    expect(broken).toEqual([]);
  });
});
