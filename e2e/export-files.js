import fs from "node:fs";

// Helpers to read the real files of an export, the same on every OS

// The pages of a pdf
export const pages = (file) =>
  [
    ...fs
      .readFileSync(file)
      .toString("latin1")
      .matchAll(/\/Type\s*\/Page\b(?!s)/g),
  ].length;

// The size of the first page of a pdf in points, [width, height]
export const pageSize = (file) => {
  const box = fs
    .readFileSync(file)
    .toString("latin1")
    .match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
  return [Number(box[3]) - Number(box[1]), Number(box[4]) - Number(box[2])];
};

// The one fixed set every export path writes for 18Test, and what is in it
export const expected = {
  pdf: { file: "18test-map.pdf", pages: 1 },
};
