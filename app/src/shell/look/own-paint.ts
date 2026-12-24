// Paints a page: with a colour of ours by its name, with the pair of the reader by its values.
import {
  colourOf,
  makeReadable,
  type OwnPageColours,
  readHex,
  readPairId,
  type Rgb,
  type Tone,
  toneOf,
  writeHex,
} from "@app/core/library";
import type { ShownColour } from "./page-colours.ts";

/** The colours that are worked out from the two of a pair. */
interface WorkedOut {
  /** For what stands around the text, such as the line below the page. */
  readonly soft: string;
  readonly link: string;
}

/** The names under which every page finds its colours (ui/page-colours.css). */
const NAMES = {
  paper: "--look-paper",
  text: "--look-on-paper",
  soft: "--look-soft-on-paper",
  link: "--look-link-on-paper",
} as const;

/** The hue of a link when the letters are grey: that of the links in our own colours. */
const HUE_OF_LINKS = 342;
/** Below this strength nobody sees a hue. */
const GREY = 12;
/** How much of the letters is in the soft colour. The rest is paper. */
const SOFT_SHARE = 0.78;

/** Works out the quieter colour and that of a link. Both can be read on the paper, whatever the pair is. */
export function workOut({ text, paper }: OwnPageColours): WorkedOut {
  const [ink, ground] = [readHex(text), readHex(paper)];
  const { hue, strength, lightness } = toneOf(ink);
  const link: Tone = {
    hue: strength < GREY ? HUE_OF_LINKS : hue,
    strength: Math.max(strength, 65),
    // Neither black nor white, or nobody would see its hue.
    lightness: Math.min(Math.max(lightness, 35), 75),
  };
  const mixed = ink.map((part, at) =>
    Math.round(part * SOFT_SHARE + (ground[at] ?? 0) * (1 - SOFT_SHARE)),
  ) as unknown as Rgb; // because `map` forgets that there are three
  const readable = (tone: Tone): string => writeHex(colourOf(makeReadable(tone, ground)));
  return { soft: readable(toneOf(mixed)), link: readable(link) };
}

/**
 * Gives an element a page colour, and all in it: the attribute, and for a pair of the reader its values. It can be painted
 * again with another one.
 */
export function paintPage(element: HTMLElement, colour: ShownColour): void {
  const pair = readPairId(colour);
  const values = pair && { ...pair, ...workOut(pair) };
  element.dataset["pageColour"] = pair === undefined ? colour : "own";
  for (const name of ["paper", "text", "soft", "link"] as const) {
    element.style.setProperty(NAMES[name], values?.[name] ?? null);
  }
}

/**
 * The same for an element of React: its `ref`. It is painted before the browser draws it.
 *
 * @example
 * <div ref={paintedWith(colour)}>…</div>
 */
export const paintedWith =
  (colour: ShownColour) =>
  (element: HTMLElement | null): void => {
    if (element !== null) paintPage(element, colour);
  };
