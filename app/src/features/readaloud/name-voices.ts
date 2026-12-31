// What a reader can tell the voices of a device by. Android names them "en-gb-x-gba-local", which says nothing to anybody.
import type { Voice } from "@app/platform/voice";

interface NamingWords {
  /** The language of the app. */
  readonly language: string;
  /** Names a voice that has no name of its own, by its number among those of its country. */
  readonly nameOf: (number: number) => string;
}

/** A name that a person gave: it does not begin with the tag of the language, as the technical ones do. */
const hasOwnName = ({ name, language }: Voice): boolean =>
  !name.toLowerCase().startsWith(`${language.slice(0, 2).toLowerCase()}-`);

/** Returns the country of a voice in words, "Обединеното кралство" for "en-GB", or nothing when it names none. */
function countryOf({ language }: Voice, inLanguage: string): string | undefined {
  try {
    const { region } = new Intl.Locale(language);
    return region && new Intl.DisplayNames(inLanguage, { type: "region" }).of(region);
  } catch {
    return undefined; // the device names a language that is none
  }
}

/** Returns a language in words, "български" for "bg-BG", or nothing when nobody has named it. */
export function nameLanguage(tag: string, inLanguage: string): string | undefined {
  try {
    const { language } = new Intl.Locale(tag);
    const name = new Intl.DisplayNames(inLanguage, { type: "language", fallback: "none" }).of(
      language,
    );
    return language === "und" ? undefined : name;
  } catch {
    return undefined;
  }
}

/**
 * Names the voices, in their order. The country stands there only when there are several, because that is how they differ then.
 */
export function nameVoices(
  voices: readonly Voice[],
  { language, nameOf }: NamingWords,
): readonly string[] {
  const countries = voices.map((voice) => countryOf(voice, language));
  const hasSeveral = new Set(countries).size > 1;
  return voices.map((voice, index) => {
    const country = countries[index];
    const number = countries.slice(0, index + 1).filter((other) => other === country).length;
    const name = hasOwnName(voice) ? voice.name : nameOf(number);
    return hasSeveral && country !== undefined ? `${country} · ${name}` : name;
  });
}
