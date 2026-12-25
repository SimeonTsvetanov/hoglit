// The colours in which a reader highlights a text. Each is only a hue here: how light it is follows from the page, so that the
// letters on it can always be read, on white paper as on a black one.
import { colourOf, contrastOf, LEAST_CONTRAST, type Rgb, toneOf } from "./colours.ts";

/** The hue of each colour and how strong it is. The codes are stored with every highlight, so none is ever renamed or removed. */
const HIGHLIGHTS = {
  yellow: { hue: 48, strength: 95 },
  green: { hue: 135, strength: 55 },
  blue: { hue: 205, strength: 85 },
  pink: { hue: 335, strength: 85 },
} as const;

/** What the app marks by itself, for as long as it is of use. Nothing of it is stored. */
const PASSING = {
  /** What a search has found. */
  found: { hue: 26, strength: 95 },
  /** What a voice says now. */
  spoken: { hue: 268, strength: 75 },
} as const;

/** The permanent code of a colour. */
export type HighlightColour = keyof typeof HIGHLIGHTS;

/** Every colour, in the order in which they are offered. The first is the usual one. */
export const HIGHLIGHT_COLOURS = Object.keys(HIGHLIGHTS) as readonly HighlightColour[]; // because `keys` forgets the names

/** The name of a ground: a colour of the reader, or a mark of the app. */
type MarkTone = HighlightColour | keyof typeof PASSING;

/** Every ground that a page can show. */
export const MARK_TONES = Object.keys({ ...HIGHLIGHTS, ...PASSING }) as readonly MarkTone[]; // because of `keys` again

/** How light the ground of a highlight is on a light page, and on a dark one, when the letters allow it. */
const LIGHT_PAGE = 74;
const DARK_PAGE = 32;

/**
 * Returns the ground of a highlight on a page: as strong as the letters allow. It moves towards the paper until they can be read.
 *
 * @param ink - The colour of the letters.
 */
export function highlightOn(
  code: MarkTone,
  { ink, paper }: { readonly ink: Rgb; readonly paper: Rgb },
): Rgb {
  const isLight = toneOf(paper).lightness > toneOf(ink).lightness;
  const hue = { ...HIGHLIGHTS, ...PASSING }[code];
  const step = isLight ? 1 : -1;
  let lightness = isLight ? LIGHT_PAGE : DARK_PAGE;
  while (lightness > 0 && lightness < 100) {
    const ground = colourOf({ ...hue, lightness });
    if (contrastOf(ink, ground) >= LEAST_CONTRAST) return ground;
    lightness += step;
  }
  return paper; // no reader's own pair comes so far: letters that cannot be read on the paper itself are refused before
}
