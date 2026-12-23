// What the reader sees when the app does not open. It stands in the page itself, because the script that would say it may
// be the very thing that did not come. The style file shows it only after a while (`.start-note`), and the first drawing
// of the app removes it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_LANGUAGES, type AppLanguage, errorWordKeys } from "@app/core/contracts";
import type { Plugin } from "vite";

/** The word files of `shell.layers`, which owns APP_NOT_STARTED. */
const WORDS = join(import.meta.dirname, "../src/shell/layers/words");
/** The page of the app, as Vite names it in the build and while developing. */
const APP_PAGE = "/index.html";
/** The place in the page that the app draws into. */
const EMPTY_APP = '<div id="app"></div>';

/** Writes the start note into the empty app of the page, in every language, because none is chosen yet. */
export function addStartNote(): Plugin {
  return {
    name: "start-note",
    transformIndexHtml: (page, { path }) => {
      // A page beside the app needs no script, so there is nothing that could fail to open.
      if (path !== APP_PAGE) return page;
      if (!page.includes(EMPTY_APP)) {
        throw new Error(
          `The page has no ${EMPTY_APP}, so a reader whose app does not open would see nothing. ` +
            "Write it in app/index.html exactly like this.",
        );
      }
      return page.replace(EMPTY_APP, () => `<div id="app">${writeStartNote(readTexts)}</div>`);
    },
  };
}

/** The texts of one word file: key → text. */
type Texts = Readonly<Record<string, string>>;

function readTexts(language: AppLanguage): Texts {
  const text = readFileSync(join(WORDS, `${language}.json`), "utf8");
  return JSON.parse(text) as Texts; // because the word check reads the same file and refuses any other form
}

/**
 * Writes the note as HTML, one paragraph per language.
 *
 * @param textsOf - Returns the word file of `shell.layers` in a language.
 * @throws An error when a word file lacks one of the two texts of APP_NOT_STARTED.
 */
export function writeStartNote(textsOf: (language: AppLanguage) => Texts): string {
  const { sentence, nextStep } = errorWordKeys("APP_NOT_STARTED");
  const paragraphs = APP_LANGUAGES.map((language) => {
    const texts = textsOf(language);
    const write = (key: string): string => {
      const text = texts[key];
      if (text === undefined) {
        throw new Error(
          `${join(WORDS, `${language}.json`)} has no "${key}". Add it with its text.`,
        );
      }
      return escapeHtml(text);
    };
    // An empty address is the page itself: the link loads it again without any script.
    return `<p lang="${language}">${write(sentence)} <a href="">${write(nextStep)}</a></p>`;
  });
  return `<div class="start-note">${paragraphs.join("")}</div>`;
}

/** Lets a text hold `&` and `<` without breaking the page. */
function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}
