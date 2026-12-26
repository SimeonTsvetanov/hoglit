// What the terms of the profile and the page about deleting it say, and how they are made.
import { APP_LANGUAGES, type AppLanguage, type TextPage, textPagePath } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { fillWith } from "./fill.ts";
import { asShown, textOf, valuesOf } from "./test/built-site.ts";
import { renderTextPage, TEXT_PAGE_IDS, TEXT_PAGES } from "./text-pages.ts";

const renderIn = (page: TextPage, language: AppLanguage): string =>
  asShown(renderTextPage({ page, facts: APP, language, changedOn: "2027-03-01" }));

/** Returns what the page is built of, without its words: `h1 p p h2 p …`. */
const outlineOf = (page: string): readonly string[] =>
  [...page.matchAll(/<(h\d|p)\b/g)].map(([, tag = ""]) => tag);

/** Returns the numbers of a text: ages, days, years. */
const numbersIn = (text: string): readonly string[] => text.match(/\d+/g) ?? [];

const CASES = TEXT_PAGE_IDS.flatMap((id) =>
  APP_LANGUAGES.map((language) => ({ id, language, page: renderIn(id, language) })),
);

describe.each(CASES)("the page $id in $language", ({ id, language, page }) => {
  const { sections } = TEXT_PAGES[id][language];

  it("needs no script and no inline style, which its policy would refuse", () => {
    expect(page).not.toMatch(/<script|<style|\s(style|on\w+)="/);
  });

  it("leads back to the app and to the same page in the other languages", () => {
    expect(valuesOf("href", page).filter((target) => target === "/")).toHaveLength(2);
    for (const other of APP_LANGUAGES.filter((one) => one !== language)) {
      expect(page).toContain(`href="${textPagePath(id, other)}" hreflang="${other}"`);
    }
  });

  it("says every section, and the same as the English one: as many paragraphs, the same numbers", () => {
    const fill = fillWith(APP, language);
    const words = textOf(page).replaceAll(/\s/g, "");
    for (const { heading, paragraphs } of sections) {
      for (const text of [heading, ...paragraphs]) {
        expect(words).toContain(fill(text).replaceAll(/\s/g, ""));
      }
    }
    expect(outlineOf(page)).toEqual(outlineOf(renderIn(id, "en")));
    expect(numbersIn(JSON.stringify(sections))).toEqual(
      numbersIn(JSON.stringify(TEXT_PAGES[id].en.sections)),
    );
  });
});

it("leads from the page about deleting straight to the profile, in every language", () => {
  for (const language of APP_LANGUAGES) {
    expect(valuesOf("href", renderIn("delete-profile", language))).toContain("/#main.profile");
  }
});

it("has the addresses that the listing in the store and our letters name", () => {
  expect(CASES.map(({ id, language }) => textPagePath(id, language))).toEqual([
    "/terms/",
    "/terms/bg/",
    "/delete-profile/",
    "/delete-profile/bg/",
  ]);
});
