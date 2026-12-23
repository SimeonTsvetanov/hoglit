// What the reader can choose, and which look that means now.
import type { Daylight, PartOfDay } from "../daylight/index.ts";
import type { Look } from "./looks.ts";

/** One look for ever, or the one that fits the light outside. The words of `look.changed` and of the record to come. */
export type LookChoice = "automatic" | Look;

/** What holds for a reader who has chosen nothing. Nothing is stored for them, so a later version may have a better default. */
export const DEFAULT_CHOICE: LookChoice = "automatic";

/** What Automatic shows: Glass while the sun is up, and Dusk from the first orange light of the evening to sunrise. */
const LOOK_OF: Readonly<Record<PartOfDay, Look>> = { day: "glass", sunset: "dusk", night: "dusk" };

/** Returns the look to show. */
export function lookFor(choice: LookChoice, { part }: Daylight): Look {
  return choice === "automatic" ? LOOK_OF[part] : choice;
}
