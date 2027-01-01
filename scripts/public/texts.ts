// The texts of the public surfaces, with the facts in them.
import type { AppLanguage } from "@app/core/contracts";
import type { AppFacts, Platform } from "../../app.config.ts";
import { COMPARE_BG } from "../../site/pages/compare/bg.ts";
import { COMPARE_EN } from "../../site/pages/compare/en.ts";
import { FORMATS_BG } from "../../site/pages/formats/bg.ts";
import { FORMATS_EN } from "../../site/pages/formats/en.ts";
import { FRAME_BG } from "../../site/pages/frame/bg.ts";
import { FRAME_EN } from "../../site/pages/frame/en.ts";
import { HOME_BG } from "../../site/pages/home/bg.ts";
import { HOME_EN } from "../../site/pages/home/en.ts";
import type { FrameTexts, HomeTexts } from "../../site/pages/home/texts.ts";
import type { CompareTexts } from "../../site/pages/compare/texts.ts";
import type { FormatsTexts } from "../../site/pages/formats/texts.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { fillWith, type Fill } from "./fill.ts";

/** The texts of the home page, by language. A new language gets its line here. */
export const HOME_TEXTS: Readonly<Record<AppLanguage, HomeTexts>> = { en: HOME_EN, bg: HOME_BG };
/** The words of the frame, by language. */
export const FRAME_TEXTS: Readonly<Record<AppLanguage, FrameTexts>> = {
  en: FRAME_EN,
  bg: FRAME_BG,
};
/** The comparison with other apps, by language. */
export const COMPARE_TEXTS: Readonly<Record<AppLanguage, CompareTexts>> = {
  en: COMPARE_EN,
  bg: COMPARE_BG,
};
/** The page about the kinds of files, by language. */
export const FORMATS_TEXTS: Readonly<Record<AppLanguage, FormatsTexts>> = {
  en: FORMATS_EN,
  bg: FORMATS_BG,
};

/** Everything a surface says in one language. */
export interface FilledTexts extends HomeTexts {
  readonly language: AppLanguage;
  /** The name and what it is, in a few words: the title in the store. */
  readonly shortTitle: string;
  /** One sentence, for the store and the head of README.md. */
  readonly sentence: string;
  readonly frame: FrameTexts;
  readonly compare: CompareTexts;
  readonly files: FormatsTexts;
}

/**
 * Returns the texts of a language with the facts put in.
 *
 * @throws {@link ExpectedFailure} when a text is empty or asks for a fact that does not exist.
 */
export function fillTexts(
  language: AppLanguage,
  facts: AppFacts,
  home: HomeTexts = HOME_TEXTS[language],
): FilledTexts {
  const fill = fillWith(facts, language);
  const from = <Value>(value: Value, page: string): Value =>
    fillDeep(value, fill, `site/pages/${page}/${language}.ts`);
  const about = fillDeep(facts.about[language], fill, `"about.${language}" of app.config.ts`);
  return {
    ...from(home, "home"),
    language,
    shortTitle: `${facts.name}: ${about.tagline}`,
    sentence: about.description,
    frame: from(FRAME_TEXTS[language], "frame"),
    compare: from(COMPARE_TEXTS[language], "compare"),
    files: from(FORMATS_TEXTS[language], "formats"),
  };
}

/** Says whether the app can be had on a platform today. */
export function isAvailable(
  platform: Platform,
): platform is Extract<Platform, { state: "available" }> {
  return platform.state === "available";
}

/**
 * Puts the facts into every text of a value, however deep it lies. The shape stays, so the type does too.
 *
 * @param place - Where the texts are written, for the message.
 * @throws {@link ExpectedFailure} when a text is empty or does not fit the facts.
 */
export function fillDeep<Value>(value: Value, fill: Fill, place: string): Value {
  return JSON.parse(JSON.stringify(value), (key, item: unknown) => {
    if (typeof item !== "string") return item;
    if (item.trim() !== "") return fill(item);
    throw new ExpectedFailure(`${place} has an empty text at "${key}": write it.`);
  }) as Value; // because the reviver replaces a text by a text and nothing else
}
