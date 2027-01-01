import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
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

  // A kind of file may be named where a sentence is about that kind; the lists of them are made from the facts.
  it.each([APP.name, APP.domain, String(APP.minimumAge)])(
    "do not repeat the fact %s, which they name in braces",
    (fact) => {
      expect(words).not.toContain(fact);
    },
  );

  it("have as many lines everywhere as the English ones, so that no language leaves one out", () => {
    const count = ({
      steps,
      cabins,
      zeros,
      numbers,
      questions,
    }: typeof home): readonly number[] => [
      steps.length,
      ...Object.values(cabins).map(({ points }) => points.length),
      zeros.list.length,
      numbers.list.length,
      questions.length,
    ];
    expect(count(home)).toEqual(count(HOME_TEXTS.en));
  });

  it("fit a search result", () => {
    const { title, description } = fillTexts(language, APP);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(description.length).toBeLessThanOrEqual(155);
  });

  it("have the facts in the tagline and the sentence for the store too", () => {
    const about = { tagline: "{name} for books", description: "{name} opens {comics}." };
    const texts = fillTexts(language, { ...APP, about: { ...APP.about, [language]: about } });
    expect(texts.shortTitle).toBe(`${APP.name}: ${APP.name} for books`);
    expect(texts.sentence).toBe(`${APP.name} opens ${APP.formats.comics.join(", ")}.`);
  });

  it("may not be empty", () => {
    const about = { ...APP.about, [language]: { ...APP.about[language], tagline: " " } };
    expect(() => fillTexts(language, { ...APP, about })).toThrow(
      `"about.${language}" of app.config.ts has an empty text at "tagline"`,
    );
    const zeros = { ...home.zeros, heading: "" };
    expect(() => fillTexts(language, APP, { ...home, zeros })).toThrow(
      `site/pages/home/${language}.ts has an empty text at "heading"`,
    );
  });
});
