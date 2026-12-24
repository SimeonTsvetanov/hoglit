// The texts of a failure with its values in their places. Which code has which values: VALUES_IN_WORDS of core.contracts.
import type { AppLanguage, Failure, SentenceValues } from "@app/core/contracts";

const KILOBYTE = 1024;
/** The units a size is written in, from the smallest. The browser knows their names. */
const UNITS = ["kilobyte", "megabyte", "gigabyte"] as const;

/** How a language puts a name into a sentence. */
const QUOTES = {
  en: ["“", "”"],
  bg: ["„", "“"],
} as const satisfies Readonly<Record<AppLanguage, readonly [string, string]>>;

/** Stands for the name of a file that has none. */
const NAMELESS = "…";

type ValueName = keyof SentenceValues;

/**
 * How each value is written. The table goes by the name and not by the type, because not every number is a size, and the
 * compiler asks for the line of a new value.
 */
const WRITERS: {
  readonly [Name in ValueName]: (value: SentenceValues[Name], language: AppLanguage) => string;
} = {
  format: (name) => name,
  names: writeNames,
  needed: writeBytes,
  used: writeBytes,
};

/**
 * Writes the values of a failure into one of its texts, where the text has their names in braces. The compiler makes sure
 * that the failure has them all, and the check of the word files that the texts name no others.
 *
 * @example
 * const failure = { code: "FORMAT_LATER", values: { format: "PDF" } } as const;
 * fillFailureText("The app does not open {format} yet.", failure, "en"); // "The app does not open PDF yet."
 */
export function fillFailureText(text: string, failure: Failure, language: AppLanguage): string {
  if (!("values" in failure)) return text;
  const values: Partial<SentenceValues> = failure.values;
  return text.replaceAll(/\{(\w+)\}/g, (place, name: string) => {
    if (!isValueName(name)) return place;
    const value = values[name];
    return value === undefined ? place : writeValue(name, value, language);
  });
}

const isValueName = (name: string): name is ValueName => Object.hasOwn(WRITERS, name);

/** Looks the writer up in a function of its own, so that the compiler sees that name and value belong together. */
function writeValue<Name extends ValueName>(
  name: Name,
  value: SentenceValues[Name],
  language: AppLanguage,
): string {
  return WRITERS[name](value, language);
}

function writeNames(names: readonly string[], language: AppLanguage): string {
  const [before, after] = QUOTES[language];
  const quoted = names.map((name) => `${before}${name === "" ? NAMELESS : name}${after}`);
  return new Intl.ListFormat(language).format(quoted);
}

/** Writes a size as "12.6 MB". One of a few bytes counts as 0.1 kB: "0 kB" would say that there is nothing. */
function writeBytes(bytes: number, language: AppLanguage): string {
  let size = bytes === 0 ? 0 : Math.max(bytes / KILOBYTE, 0.1);
  let unit = 0;
  // Compared as it will be written, with one decimal: else a little less than 1 GB would stand there as "1,024 MB".
  while (Math.round(size * 10) / 10 >= KILOBYTE && unit < UNITS.length - 1) {
    size /= KILOBYTE;
    unit += 1;
  }
  return new Intl.NumberFormat(language, {
    style: "unit",
    unit: UNITS[unit],
    maximumFractionDigits: 1,
  }).format(size);
}
