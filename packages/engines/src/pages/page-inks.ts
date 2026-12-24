// The colours of a page. The dress brings the paper, the ink and the ink of the links; this file names no colour itself. A book
// may keep its own inks where they can be read on that paper. Its grounds always go: a grey box with black letters would be a
// light hole in a dark page.
//
// Which ink of the book can be read is only known with the paper, and that changes while the chapter stands there. So a style
// keeps the colour of the book behind a name, `color: var(--ink-…, red)`, and the names of those that cannot be read are set on
// the root of the frame.
import type { PageDress } from "@app/core/contracts";

/** WCAG 2.2 AA, for letters of every size. */
const LEAST_CONTRAST = 4.5;

/** A declaration of the colour of letters, and not a condition of a `@media`. */
const INK = /(?<=^|[{;]\s*)color: ([^;}!]+?)(?=\s*(?:[;}!]|$))/g;
/** These say "as around it", and that has been judged already. */
const AS_AROUND = /^(?:inherit|unset|currentcolor)$/i;
/** These go back to the ink of the browser, which knows nothing of the paper. */
const OF_THE_BROWSER = /^(?:initial|revert|revert-layer)$/i;

/** Every sign that a name in CSS cannot hold is written as its number, so two colours never share one. */
const nameOf = (colour: string): string =>
  `--ink-${colour.replace(/[^\w-]/g, (sign) => `_${String(sign.charCodeAt(0))}_`)}`;

/** Puts each ink in a style of the book behind its name. */
export function nameInks(style: string): string {
  return style.replace(INK, (whole, ink: string) => {
    if (AS_AROUND.test(ink)) return whole;
    return OF_THE_BROWSER.test(ink) ? "color: inherit" : `color: var(${nameOf(ink)}, ${ink})`;
  });
}

/** Lists the inks in styles from {@link nameInks}, each once. */
export function listInks(styles: Iterable<string>): readonly string[] {
  const inks = new Set<string>();
  for (const style of styles) {
    for (const [, name = "", rest = ""] of style.matchAll(/var\((--ink-[\w-]+), ([^;}!]+)\)/g)) {
      if (nameOf(rest) === name) inks.add(rest);
    }
  }
  return [...inks];
}

/** The styles of a page about colour: those that yield to the book, and those that do not. */
export function styleOfInks({
  textColour,
  linkColour,
  paperColour,
}: Pick<PageDress, "textColour" | "linkColour" | "paperColour">): readonly [
  before: string,
  after: string,
] {
  return [
    // `mark` and `font` bring a colour without any style of the book. A drawing without a colour is black.
    `html { color: ${textColour}; }
  :where(a[data-link]) { color: ${linkColour}; text-decoration: underline; }
  :where(mark, font) { color: inherit; }
  :where(svg) { fill: currentcolor; }`,
    `html { background: ${paperColour} !important; }
  body, body * {
    background: none !important;
    -webkit-text-fill-color: currentcolor !important;
    text-shadow: none !important;
  }`,
  ];
}

/** Gives the ink of the page to every text of the book whose own could not be read on this paper. */
export function replaceInks(
  { documentElement: root }: Document,
  inks: readonly string[],
  { textColour, paperColour }: Pick<PageDress, "textColour" | "paperColour">,
): void {
  if (inks.length === 0) return;
  const read = createColourReader(root);
  const paper = read(paperColour);
  for (const ink of inks) {
    const colour = read(ink);
    const canBeRead =
      colour !== undefined && paper !== undefined && contrastOf(colour, paper) >= LEAST_CONTRAST;
    if (canBeRead) root.style.removeProperty(nameOf(ink));
    else root.style.setProperty(nameOf(ink), textColour);
  }
  read.end();
}

/** Red, green and blue, each from 0 to 255. */
export type Rgb = readonly [red: number, green: number, blue: number];

/** Returns what the browser makes of a colour, or nothing for one that is seen through or stands in no `rgb()`. */
interface ColourReader {
  (colour: string): Rgb | undefined;
  readonly end: () => void;
}

/** Reads colours with an element that nobody sees: only the browser knows every way to write one. */
function createColourReader(root: HTMLElement): ColourReader {
  const { defaultView, body } = root.ownerDocument;
  const probe = root.ownerDocument.createElement("i");
  probe.hidden = true;
  body.after(probe); // beside the text, which is counted
  const read = (colour: string): Rgb | undefined => {
    probe.style.color = "";
    probe.style.color = colour;
    if (probe.style.color === "" || defaultView === null) return undefined;
    return readRgb(defaultView.getComputedStyle(probe).color);
  };
  return Object.assign(read, {
    end: () => {
      probe.remove();
    },
  });
}

/** Reads `rgb(1, 2, 3)`, the form in which every browser answers for the usual colours. */
export function readRgb(text: string): Rgb | undefined {
  const [, red, green, blue] = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(text) ?? [];
  return blue === undefined ? undefined : [Number(red), Number(green), Number(blue)];
}

/** Returns the contrast of two colours as WCAG 2.2 calculates it, from 1 to 21. */
export function contrastOf(one: Rgb, other: Rgb): number {
  const [light, dark] = [brightnessOf(one), brightnessOf(other)].toSorted((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

function brightnessOf([red, green, blue]: Rgb): number {
  const linear = (part: number): number => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}
