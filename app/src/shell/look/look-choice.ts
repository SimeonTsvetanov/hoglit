// What the reader can choose, and which look that means now.
import type { Daylight, PartOfDay } from "../daylight/index.ts";
import { type Look, LOOKS } from "./looks.ts";

/** Everything the reader can choose: the look that fits the light outside, or one for ever. The words of `look.changed`. */
export const LOOK_CHOICES = ["automatic", ...LOOKS] as const;

/** One of {@link LOOK_CHOICES}. */
export type LookChoice = "automatic" | Look;

/** What holds for a reader who has chosen nothing. Nothing is stored for them, so a later version may have a better default. */
export const DEFAULT_CHOICE: LookChoice = "automatic";

/** Reads a stored word. A look that this version does not know, of a newer one, counts as no choice. */
export function toLookChoice(word: string | null | undefined): LookChoice {
  return LOOK_CHOICES.find((choice) => choice === word) ?? DEFAULT_CHOICE;
}

/** What Automatic shows: Glass while the sun is up, and Dusk from the first orange light of the evening to sunrise. */
const LOOK_OF: Readonly<Record<PartOfDay, Look>> = { day: "glass", sunset: "dusk", night: "dusk" };

/** Returns the look to show. */
export function lookFor(choice: LookChoice, { part }: Daylight): Look {
  return choice === "automatic" ? LOOK_OF[part] : choice;
}
