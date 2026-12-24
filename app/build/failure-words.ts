// Failures that no script can tell the reader about: their words are written into a page, in every language, because none is
// chosen there.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  APP_LANGUAGES,
  type AppLanguage,
  errorWordKeys,
  type PlainErrorCode,
} from "@app/core/contracts";
import { html, type Html, joinHtml } from "../../scripts/public/html.ts";

/** The word files of `shell.layers`, which owns these failures. */
const WORDS = join(import.meta.dirname, "../src/shell/layers/words");

/** The texts of one word file: key → text. */
export type Texts = Readonly<Record<string, string>>;

/** Returns the word file of `shell.layers` in a language. */
export function readTexts(language: AppLanguage): Texts {
  const text = readFileSync(join(WORDS, `${language}.json`), "utf8");
  return JSON.parse(text) as Texts; // because the word check reads the same file and refuses any other form
}

/**
 * Writes a failure of `shell.layers`, one paragraph per language. Its next step is a link that loads the page again.
 *
 * @param textsOf - Returns the word file in a language.
 * @throws An error when a word file lacks one of the two texts.
 */
export function writeFailure(
  code: PlainErrorCode,
  textsOf: (language: AppLanguage) => Texts = readTexts,
): Html {
  const { sentence, nextStep } = errorWordKeys(code);
  const paragraphs = APP_LANGUAGES.map((language) => {
    const texts = textsOf(language);
    const say = (key: string): string => {
      const text = texts[key];
      if (text !== undefined) return text;
      throw new Error(`${join(WORDS, `${language}.json`)} has no "${key}". Add it with its text.`);
    };
    // An empty address is the page itself: the link loads it again without any script.
    return html`<p lang="${language}">${say(sentence)} <a href="">${say(nextStep)}</a></p>`;
  });
  return joinHtml(paragraphs);
}
