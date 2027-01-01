// The questions and answers of the help in the app, for the website: the same words, so an answer is written once.
import type { AppLanguage } from "@app/core/contracts";
import helpBg from "../../app/src/features/help/help-words/help-bg.json" with { type: "json" };
import helpEn from "../../app/src/features/help/help-words/help-en.json" with { type: "json" };

/** A question of the help. */
export interface HelpEntry {
  /** Its place on the page: `/help/#install`. */
  readonly id: string;
  readonly title: string;
  readonly text: string;
}

const WORDS: Readonly<Record<AppLanguage, Readonly<Record<string, string>>>> = {
  en: helpEn,
  bg: helpBg,
};

/** The ones that the menu of every page names. */
export const HELP_IN_MENU: readonly string[] = ["install", "add", "aloud", "offline", "move"];

/** Returns all of them, in the order of the app. */
export function listHelp(language: AppLanguage): readonly HelpEntry[] {
  const words = WORDS[language];
  return Object.keys(words).flatMap((key) => {
    const id = /^help\.(\w+)\.title$/.exec(key)?.[1];
    const title = words[key];
    const text = id === undefined ? undefined : words[`help.${id}.text`];
    return id === undefined || title === undefined || text === undefined
      ? []
      : [{ id, title, text }];
  });
}
