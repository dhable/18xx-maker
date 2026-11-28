// The geometry of one Age of Steam hex, in the frame every hex is drawn in: a
// flat-top hex (points left and right) centered on 0,0 that is 150 units from
// flat to flat (the map scales it to the configured hex width).
//
// Sides are numbered like the rest of the map code, clockwise from the bottom:
// 1 bottom, 2 lower left, 3 upper left, 4 top, 5 upper right, 6 lower right.

export const APOTHEM = 75;
export const RADIUS = APOTHEM / Math.cos(Math.PI / 6);
export const WIDTH = 2 * APOTHEM;

const round = (n) => Math.round(n * 1000) / 1000 + 0;
const toRadians = (degrees) => (degrees * Math.PI) / 180;

// The point `length` from the center in a direction (degrees, y down)
export const polar = (degrees, length) => [
  round(length * Math.cos(toRadians(degrees))),
  round(length * Math.sin(toRadians(degrees))),
];

export const isSide = (side) =>
  Number.isInteger(side) && side >= 1 && side <= 6;

// The direction (degrees, y down) from the center to the middle of a side
export const sideAngle = (side) => 90 + 60 * (side - 1);

// The point `length` from the center towards the middle of a side
export const sidePoint = (side, length = APOTHEM) =>
  polar(sideAngle(side), length);

// The two corners of a side
export const sideCorners = (side) => [
  polar(sideAngle(side) - 30, RADIUS),
  polar(sideAngle(side) + 30, RADIUS),
];

// The points of the hex outline, `inset` units inside the edge
export const hexPoints = (inset = 0) =>
  [0, 60, 120, 180, 240, 300]
    .map((angle) => polar(angle, (APOTHEM - inset) / Math.cos(Math.PI / 6)))
    .map(([x, y]) => `${x},${y}`)
    .join(" ");

const point = ([x, y]) => `${x} ${y}`;

// How far from the center the control points of a river curve are: the curve
// leaves a side square to it, so the lines of two neighbouring hexes join
// without a kink.
const CONTROL = 0.45 * APOTHEM;

// The path of a river from one end to the other: a side (1-6) or "center".
// Undefined when an end is neither.
export const riverPath = ([from, to] = []) => {
  const end = (e) =>
    e === "center" ? [0, 0] : isSide(e) ? sidePoint(e) : undefined;
  const control = (e) => (e === "center" ? [0, 0] : sidePoint(e, CONTROL));
  const a = end(from);
  const b = end(to);
  if (!a || !b) return undefined;
  if (from === "center" || to === "center" || from === to) {
    return `M ${point(a)} L ${point(b)}`;
  }
  return `M ${point(a)} C ${point(control(from))} ${point(control(to))} ${point(b)}`;
};

// An arc of a circle around the center from one angle to another (degrees,
// y down). Clockwise when `to` is larger than `from`.
export const arcPath = (radius, from, to) => {
  const [x1, y1] = polar(from, radius);
  const [x2, y2] = polar(to, radius);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const sweep = to > from ? 1 : 0;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} ${sweep} ${x2} ${y2}`;
};

// The font size that fits `text` on `length` units: the size wanted, made
// smaller for long text. A glyph is about `advance` of the size wide.
export const fitFontSize = (text, size, length, advance = 0.55) => {
  const chars = String(text ?? "").length;
  if (chars === 0) return size;
  return round(Math.min(size, length / (chars * advance)));
};
