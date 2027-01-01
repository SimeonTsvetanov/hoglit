// The languages by the number that Windows gives to them. The lower ten bits tell the language, and the upper ones the country.

const LANGUAGES: ReadonlyMap<number, string> = new Map([
  [0x01, "ar"],
  [0x02, "bg"],
  [0x04, "zh"],
  [0x05, "cs"],
  [0x06, "da"],
  [0x07, "de"],
  [0x08, "el"],
  [0x09, "en"],
  [0x0a, "es"],
  [0x0b, "fi"],
  [0x0c, "fr"],
  [0x0d, "he"],
  [0x0e, "hu"],
  [0x10, "it"],
  [0x11, "ja"],
  [0x12, "ko"],
  [0x13, "nl"],
  [0x14, "no"],
  [0x15, "pl"],
  [0x16, "pt"],
  [0x18, "ro"],
  [0x19, "ru"],
  [0x1b, "sk"],
  [0x1d, "sv"],
  [0x1f, "tr"],
  [0x22, "uk"],
  [0x23, "be"],
  [0x24, "sl"],
  [0x2f, "mk"],
]);

/** Returns the language of a number, as in `\deflang1026` of an RTF, or `undefined` when it names none that is known here. */
export const languageOf = (number: number): string | undefined => LANGUAGES.get(number & 0x3ff);
