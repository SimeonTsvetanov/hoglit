// Lets the reader's size and line spacing reach the letters of a book that sets its own. A length such as `12pt` would stay as
// it is however large the reader wants the letters, so it becomes a share of the reader's size.

/** The size that a book counts on when it writes a length: that of a browser which nobody has changed. */
const USUAL_SIZE = 16;
/** The line spacing with which the lines of a book stay as the book has them. */
const USUAL_LINE_SPACING = 1.5;

/** How much further apart, or closer, the reader wants the lines than the book has them. */
const LINE_SHARE = "--line-share";
/** The line spacing itself, for a book that takes back what it has set before. */
const LINE_SPACING = "--line-spacing";

/** The absolute lengths of CSS, in pixels. */
const PIXELS: ReadonlyMap<string, number> = new Map([
  ["px", 1],
  ["pt", 4 / 3],
  ["pc", 16],
  ["in", 96],
  ["cm", 96 / 2.54],
  ["mm", 96 / 25.4],
  ["q", 96 / 101.6],
]);
/** The sizes with a name, as shares of the usual one. */
const NAMED_SIZES: ReadonlyMap<string, number> = new Map([
  ["xx-small", 9 / 16],
  ["x-small", 10 / 16],
  ["small", 13 / 16],
  ["medium", 1],
  ["large", 18 / 16],
  ["x-large", 24 / 16],
  ["xx-large", 2],
  ["xxx-large", 3],
]);

const ABSOLUTE_LENGTH = /(?<![\w.-])(\d*\.?\d+)(px|pt|pc|in|cm|mm|q)\b/gi;
/** The declarations about letters, and not a condition of a `@media`. */
const ABOUT_LETTERS = /(?<=^|[{;]\s*)(font-size|line-height|font): ([^;}!]+?)(?=\s*(?:[;}!]|$))/g;
/** The line height inside the short form: `font: 12px / 1.2 serif`. */
const LINE_IN_FONT = /\s*\/\s*([\d.]+(?:%|[a-z]+)?)/i;

/** Returns the custom properties that {@link fitLetters} asks for, to be set on the root. */
export function letterMeasures(lineSpacing: number): string {
  return `${LINE_SHARE}: ${String(lineSpacing / USUAL_LINE_SPACING)}; ${LINE_SPACING}: ${String(lineSpacing)};`;
}

/** Makes every size and line height in a style of the book follow what the reader has chosen. */
export function fitLetters(style: string): string {
  return style.replace(ABOUT_LETTERS, (_, property: string, value: string) => {
    if (property === "font-size") return `font-size: ${fitSize(value)}`;
    if (property === "line-height") return `line-height: ${fitLine(value)}`;
    const [line, height] = LINE_IN_FONT.exec(value) ?? [];
    if (line === undefined || height === undefined) return `font: ${followSize(value)}`;
    const [size = "", family = ""] = value.split(line);
    return `font: ${followSize(size)} / ${fitLine(height)}${family}`;
  });
}

function fitSize(size: string): string {
  const share = NAMED_SIZES.get(size);
  return share === undefined ? followSize(size) : `${String(share)}rem`;
}

function fitLine(height: string): string {
  if (height === "normal") return `var(${LINE_SPACING})`;
  // A word such as `inherit` has no number in it.
  return /\d/.test(height) ? `calc(${followSize(height)} * var(${LINE_SHARE}))` : height;
}

/** Writes absolute lengths as shares of the size on the root, which is the reader's. */
function followSize(value: string): string {
  return value.replace(ABSOLUTE_LENGTH, (_, number: string, unit: string) => {
    const pixels = Number(number) * (PIXELS.get(unit.toLowerCase()) ?? 1);
    return `${String(Number((pixels / USUAL_SIZE).toFixed(4)))}rem`;
  });
}
