// Numbers in the language of the reader, with the word that belongs to them: "1 minute", "2 minutes".
import type { AppLanguage } from "@app/core/contracts";
import { fillText } from "./fill-text.ts";

/** The forms that a word takes after a whole number, in every language of the app. Another language may need more. */
type CountForm = "one" | "other";

/**
 * The keys that have a text for every form, without the form: `minutes` for `minutes.one` and `minutes.other`. A key that
 * lacks one of them is no such key, so whoever uses it does not compile.
 */
export type CountedKey<
  Key extends string,
  All extends string = Key,
> = Key extends `${infer Name}.other` ? (`${Name}.one` extends All ? Name : never) : never;

/** Says which form a language takes after a number. */
export function formAfter(language: AppLanguage, count: number): CountForm {
  return new Intl.PluralRules(language).select(count) === "one" ? "one" : "other";
}

/** Writes a number into the text of its form, where that says `{count}`. */
export function writeCount(language: AppLanguage, text: string, count: number): string {
  return fillText(text, { count: new Intl.NumberFormat(language).format(count) });
}

/** Writes per cent as the language does: 34 becomes "34%", and "34 %" where a space belongs there. */
export function writePercent(language: AppLanguage, percent: number): string {
  return new Intl.NumberFormat(language, { style: "percent" }).format(percent / 100);
}
