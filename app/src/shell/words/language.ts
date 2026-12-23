// The language of the app's own texts: what the reader chose, and what to begin with.
import {
  APP_LANGUAGES,
  type AppLanguage,
  defineRecord,
  type RecordKind,
} from "@app/core/contracts";
import * as z from "zod/mini";

/** The language the reader chose: one record, under the id `app`. Without a choice there is none. */
export const LANGUAGE: RecordKind<{ readonly language: AppLanguage }> = defineRecord({
  name: "language",
  version: 2,
  fields: { language: z.enum(APP_LANGUAGES) },
});

/** For a device that knows none of our languages: more of its readers can read English than Bulgarian. */
const FALLBACK: AppLanguage = "en";

/**
 * Returns the first of the device's languages that the app has, else English.
 *
 * @param tags - `navigator.languages`: tags such as `bg-BG` or `en`, the reader's favourite first.
 */
export function languageOfDevice(tags: readonly string[]): AppLanguage {
  return tags.map(toAppLanguage).find((language) => language !== undefined) ?? FALLBACK;
}

/** Looks only at the language of a tag: `bg-BG` and `BG` are Bulgarian, `bgs`, a language of the Philippines, is not. */
function toAppLanguage(tag: string): AppLanguage | undefined {
  const [language] = tag.toLowerCase().split("-");
  return APP_LANGUAGES.find((known) => known === language);
}
