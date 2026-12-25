// Which voices can read a language, and which one of them does.
import type { Voice } from "@app/platform/voice";

/** "bg" of "bg-BG". */
const primaryOf = (language: string): string => language.toLowerCase().split(/[-_]/)[0] ?? "";

/** Returns the voices that speak a language, whatever its country, in the order of the device: "en" has those of "en-GB" too. */
export function voicesFor(language: string, voices: readonly Voice[]): readonly Voice[] {
  const primary = primaryOf(language);
  return voices.filter((voice) => primaryOf(voice.language) === primary);
}

/**
 * Chooses the voice for a text: the one that the reader has chosen, else one of the same country, else the first that speaks the
 * language.
 *
 * @returns Nothing when no voice speaks it. One of another language would read letters and no words.
 */
export function chooseVoice(
  language: string,
  {
    voices,
    chosenId,
  }: { readonly voices: readonly Voice[]; readonly chosenId?: string | undefined },
): Voice | undefined {
  const fitting = voicesFor(language, voices);
  const wanted = language.toLowerCase();
  return (
    fitting.find(({ id }) => id === chosenId) ??
    fitting.find((voice) => voice.language.toLowerCase() === wanted) ??
    fitting[0]
  );
}
