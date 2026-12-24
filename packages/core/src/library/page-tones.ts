// The two colours of a page while a reader is changing them. Only the picker needs this, so it stands apart.
import { colourOf, makeReadable, type Tone } from "./colours.ts";

/** The two tones of a page. */
export interface PageTones {
  readonly text: Tone;
  readonly paper: Tone;
}

/** Returns the nearest pair that can be read: the letters or the paper change, whichever has the shorter way. */
export function nearestReadable({ text, paper }: PageTones): PageTones {
  const ink = makeReadable(text, colourOf(paper));
  const ground = makeReadable(paper, colourOf(text));
  const wayOfInk = Math.abs(ink.lightness - text.lightness);
  const wayOfGround = Math.abs(ground.lightness - paper.lightness);
  return wayOfInk <= wayOfGround ? { text: ink, paper } : { text, paper: ground };
}
