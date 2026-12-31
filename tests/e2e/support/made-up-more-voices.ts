// Six voices of our own that weigh nothing: they come in ten steps, at the word of the spec, and speak the language of its book.
import type { MoreVoices, Voice } from "@app/platform/voice";

/** What a spec does with them. */
export interface MoreVoicesControls {
  /** Lets so many more tenths come in. */
  readonly letCome: (tenths: number) => void;
}

const NAMES = ["woman", "man", "woman2", "man2", "woman3", "man3"];
const STEPS = 10;

/** The voices, whether they are on the device or not. */
export const MORE_VOICES: readonly Voice[] = NAMES.map((name) => ({
  id: `own:${name}`,
  name,
  language: "en-GB",
}));

/** Makes them. */
export function createMadeUpMoreVoices(): {
  readonly more: MoreVoices;
  readonly areHere: () => boolean;
  readonly controls: MoreVoicesControls;
} {
  let come = 0;
  let onStep: (() => void) | undefined;
  const areHere = (): boolean => come >= STEPS;
  return {
    areHere,
    more: {
      voices: MORE_VOICES,
      bytes: 45_219_465,
      areHere: () => Promise.resolve(areHere()),
      bring: ({ onProgress, signal }) =>
        new Promise((resolve) => {
          signal.addEventListener("abort", () => {
            onStep = undefined;
            resolve({ ok: true, value: false });
          });
          onStep = () => {
            onProgress(come / STEPS);
            if (areHere()) resolve({ ok: true, value: true });
          };
          onStep();
        }),
      remove: () => {
        come = 0;
        return Promise.resolve();
      },
      sampleOf: ({ name }) => `/voices/hello-${name}.mp3`,
      guessPace: () => Promise.resolve(1),
    },
    controls: {
      letCome: (tenths) => {
        if (onStep === undefined) return;
        come += tenths;
        onStep();
      },
    },
  };
}
