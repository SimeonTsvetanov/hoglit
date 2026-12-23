// The texts of the public surfaces, with the facts in them.
import { TIERS } from "@app/core/entitlements";
import type { AppLanguage } from "@app/core/contracts";
import type { AppFacts, Platform } from "../../app.config.ts";
import { HOME_BG } from "../../site/pages/home/bg.ts";
import { HOME_EN } from "../../site/pages/home/en.ts";
import type { HomeTexts } from "../../site/pages/home/texts.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { fillWith, type Fill } from "./fill.ts";

/** The texts of the home page, by language. A new language gets its line here. */
export const HOME_TEXTS: Readonly<Record<AppLanguage, HomeTexts>> = { en: HOME_EN, bg: HOME_BG };

/** Everything a surface says in one language. */
export interface FilledTexts extends Omit<HomeTexts, "unreleased"> {
  readonly language: AppLanguage;
  /** The name and what it is, in a few words: the title in a search result and in the store. */
  readonly title: string;
  readonly description: string;
  /** Says that nothing can be installed yet; `undefined` from the first available platform on. */
  readonly status: string | undefined;
  /** The Pro lines, in the order of the Free/Pro table. */
  readonly proLines: readonly string[];
}

/**
 * Returns the texts of a language with the facts put in.
 *
 * @throws {@link ExpectedFailure} when a text is empty or asks for a fact that does not exist, or when the Pro lines are
 * not those of the Free/Pro table.
 */
export function fillTexts(
  language: AppLanguage,
  facts: AppFacts,
  home: HomeTexts = HOME_TEXTS[language],
): FilledTexts {
  const fill = fillWith(facts, language);
  const about = fillDeep(facts.about[language], fill, `"about.${language}" of app.config.ts`);
  const { unreleased, ...texts } = fillDeep(home, fill, `site/pages/home/${language}.ts`);
  const isReleased = facts.platforms.some(isAvailable);
  return {
    ...texts,
    language,
    title: `${facts.name}: ${about.tagline}`,
    description: about.description,
    status: isReleased ? undefined : unreleased.status,
    questions: [...(isReleased ? [] : [unreleased.question]), ...texts.questions],
    proLines: listProLines(language, texts.plans.pro),
  };
}

/** Says whether the app can be had on a platform today. */
export function isAvailable(
  platform: Platform,
): platform is Extract<Platform, { state: "available" }> {
  return platform.state === "available";
}

/** The page must not call free what is Pro, or the reverse: `TIERS` decides, and the page has a line for each row. */
function listProLines(
  language: AppLanguage,
  lines: Readonly<Record<string, string>>,
): readonly string[] {
  const place = `"plans.pro" of site/pages/home/${language}.ts`;
  const extra = Object.keys(lines).filter((id) => !(id in TIERS));
  if (extra.length > 0) {
    throw new ExpectedFailure(
      `${place} sells ${extra.join(", ")}, which the Free/Pro table (TIERS in core.entitlements) calls free: move the ` +
        'line to "plans.free".',
    );
  }
  return Object.keys(TIERS).map((id) => {
    const line = lines[id];
    if (line === undefined) {
      throw new ExpectedFailure(
        `${place} has no line for ${id}, which is not wholly free (TIERS in core.entitlements): write what Pro adds, and ` +
          'take it out of "plans.free".',
      );
    }
    return line;
  });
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
