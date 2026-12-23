import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { NOTHING_OPEN, WEB_APP_OPEN } from "./test/made-up-facts.ts";
import { fillTexts, HOME_TEXTS } from "./texts.ts";

/** Returns the words and numbers of a text; a dot belongs to one only inside it, as in `hoglit.com`. */
function wordsOf(text: string): readonly string[] {
  return text.match(/[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*/gu) ?? [];
}

it("the search for facts finds one at the end of a sentence and in an address", () => {
  expect(wordsOf("It opens a PDF. Ask hello@made-up.example.com.")).toEqual([
    ...["It", "opens", "a", "PDF", "Ask", "hello", "made", "up.example.com"],
  ]);
});

describe.each(APP_LANGUAGES)("the texts in %s", (language) => {
  const home = HOME_TEXTS[language];
  // The texts and not their file, whose comments may have a date in them.
  const words = wordsOf(JSON.stringify(home));

  it.each([APP.name, APP.domain, String(APP.minimumAge), ...Object.values(APP.formats).flat()])(
    "do not repeat the fact %s, which they name in braces",
    (fact) => {
      expect(words).not.toContain(fact);
    },
  );

  it("have as many lines everywhere as the English ones, so that no language leaves one out", () => {
    const count = ({ sections, plans, questions }: typeof home): readonly number[] => [
      ...Object.values(sections).map(({ paragraphs }) => paragraphs.length),
      plans.free.length,
      questions.length,
    ];
    expect(count(home)).toEqual(count(HOME_TEXTS.en));
  });

  it("say that nothing can be installed until the first platform is available", () => {
    const { question } = home.unreleased;
    const before = fillTexts(language, NOTHING_OPEN);
    const later = fillTexts(language, WEB_APP_OPEN);

    expect(before.status).toBe(home.unreleased.status.replace("{name}", APP.name));
    expect(before.questions).toHaveLength(home.questions.length + 1);
    expect(before.questions[0]?.question).toBe(question.question.replace("{name}", APP.name));
    expect(later.status).toBeUndefined();
    expect(later.questions).toHaveLength(home.questions.length);
  });

  it("have the facts in the tagline and the description too", () => {
    const about = { tagline: "{name} for books", description: "{name} opens {comics}." };
    const texts = fillTexts(language, { ...APP, about: { ...APP.about, [language]: about } });
    expect(texts.title).toBe(`${APP.name}: ${APP.name} for books`);
    expect(texts.description).toBe(`${APP.name} opens ${APP.formats.comics.join(", ")}.`);
  });

  it("may not be empty", () => {
    const about = { ...APP.about, [language]: { ...APP.about[language], tagline: " " } };
    expect(() => fillTexts(language, { ...APP, about })).toThrow(
      `"about.${language}" of app.config.ts has an empty text at "tagline"`,
    );
    const pro = { ...home.plans.pro, "feature.sync": "" };
    expect(() => fillTexts(language, APP, { ...home, plans: { ...home.plans, pro } })).toThrow(
      `site/pages/home/${language}.ts has an empty text at "feature.sync"`,
    );
  });

  it("refuse to call free what the Free/Pro table does not", () => {
    const pro = Object.fromEntries(
      Object.entries(home.plans.pro).filter(([id]) => id !== "feature.sync"),
    );
    expect(() => fillTexts(language, APP, { ...home, plans: { ...home.plans, pro } })).toThrow(
      `site/pages/home/${language}.ts has no line for feature.sync`,
    );
  });

  it("refuse to sell what the Free/Pro table calls free", () => {
    const pro = { ...home.plans.pro, "feature.notes": "Notes" };
    expect(() => fillTexts(language, APP, { ...home, plans: { ...home.plans, pro } })).toThrow(
      /sells feature\.notes.*calls free/,
    );
  });
});
