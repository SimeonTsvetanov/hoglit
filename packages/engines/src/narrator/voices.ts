// The six voices, as the rest of the app sees them.
import type { Voice } from "@app/platform/voice";

/** What every one of their ids begins with, so that they are never taken for a voice of the device. */
const ID = "own:";

/** The names that the networks were trained with, each at the place of its number. They stay for ever: a choice of the reader is kept under them. */
const NAMES = ["woman", "man", "woman2", "man2", "woman3", "man3"] as const;

/** The six voices, by their numbers. */
export const NARRATOR_VOICES: readonly Voice[] = NAMES.map((name) => ({
  id: `${ID}${name}`,
  name,
  language: "bg-BG",
}));

/** Returns the number of a voice, or -1 for one of the device. */
export const numberOfVoice = (id: string): number =>
  NARRATOR_VOICES.findIndex((voice) => voice.id === id);
