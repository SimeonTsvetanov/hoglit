// What the privacy page says and how it is made. That it names every kind the app stores is tested in
// app/test/stored-kinds.test.ts; how it looks and that it opens without a connection, in tests/e2e/shipped/privacy.spec.ts.
import { APP_LANGUAGES, type AppLanguage, privacyPath, textPagePath } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP, type AppFacts } from "../../app.config.ts";
import { fillWith } from "./fill.ts";
import { PRIVACY_TEXTS, renderPrivacyPage } from "./privacy-page.ts";
import { asShown, textOf, valuesOf } from "./test/built-site.ts";

/** Facts that nobody could take for the real ones. */
const FACTS: AppFacts = {
  ...APP,
  name: "Made-up",
  domain: "example.com",
  minimumAge: 7,
  platforms: [{ id: "web", state: "soon", address: "https://read.example.com/" }],
  owner: { name: { en: "Ann & Son", bg: "Анна и син" }, mailProvider: "Post <1>" },
};

const renderIn = (language: AppLanguage): string =>
  asShown(renderPrivacyPage({ facts: FACTS, language, changedOn: "2027-03-01" }));

/** Returns what the page is built of, without its words: `h1 p p h2 ul li li …`. */
const outlineOf = (page: string): readonly string[] =>
  [...page.matchAll(/<(h\d|p|ul|li)\b/g)].map(([, tag = ""]) => tag);

/** Returns every text of a value, however deep it lies. */
const listTexts = (value: unknown): readonly string[] =>
  typeof value === "string" ? [value] : Object.values(value ?? {}).flatMap(listTexts);

/** Leaves out the spaces: `textOf` puts one where a link ends, and a browser does not. */
const withoutSpaces = (text: string): string => text.replaceAll(/\s/g, "");

/** Returns the numbers of a text, sorted, because languages write an address in different orders. */
const numbersIn = (text: string): readonly string[] => (text.match(/\d+/g) ?? []).toSorted();

describe.each(APP_LANGUAGES)("the privacy page in %s", (language) => {
  const page = renderIn(language);
  const texts = PRIVACY_TEXTS[language];
  const fill = fillWith(FACTS, language);

  it("needs no script and no inline style, which its policy would refuse", () => {
    expect(page).not.toMatch(/<script|<style|\s(style|on\w+)="/);
  });

  it("says its language, and names each other one in that language", () => {
    expect(page).toContain(`<html lang="${language}"`);
    for (const other of APP_LANGUAGES.filter((one) => one !== language)) {
      expect(page).toContain(`href="${privacyPath(other)}" hreflang="${other}" lang="${other}"`);
    }
  });

  it("leads back to the app, above the text and below it", () => {
    expect(valuesOf("href", page).filter((target) => target === "/")).toHaveLength(2);
  });

  it("has the headings, paragraphs and points of the English one, in the same order", () => {
    expect(outlineOf(page)).toEqual(outlineOf(renderIn("en")));
    expect(outlineOf(page).filter((tag) => tag === "h1")).toHaveLength(1);
  });

  it("shows every text that is written for it", () => {
    // The description is for search results, so it stands in an attribute.
    const shown = withoutSpaces([textOf(page), ...valuesOf("content", page)].join(" "));
    for (const text of listTexts(texts)) expect(shown).toContain(withoutSpaces(fill(text)));
  });

  it("has the sections in the order in which they are written", () => {
    const headings = [...page.matchAll(/<h[23]>(.*?)<\/h[23]>/g)].map(([, heading]) => heading);
    expect(headings).toEqual(Object.values(texts.sections).map(({ heading }) => fill(heading)));
  });

  it("names the numbers of the English one: days, articles of the law, addresses", () => {
    expect(listTexts(texts).map(numbersIn)).toEqual(listTexts(PRIVACY_TEXTS.en).map(numbersIn));
  });

  it("shows the facts, and lets no fact become markup", () => {
    const words = textOf(page);
    for (const fact of [
      "Made-up",
      "read.example.com",
      "7",
      FACTS.owner.name[language],
      "Post <1>",
    ]) {
      expect(words).toContain(fact);
    }
    expect(page).toContain(
      language === "en" ? '<time datetime="2027-03-01">1 March 2027</time>' : "1 март 2027",
    );
  });

  it("makes a link of each address, without the sign behind it", () => {
    expect(new Set(valuesOf("href", page))).toEqual(
      new Set([
        ...["/", "/icon.svg", "/build/privacy-page.css"],
        ...APP_LANGUAGES.filter((one) => one !== language).map(privacyPath),
        "https://www.cloudflare.com/privacypolicy/",
        "https://policies.google.com/privacy/",
        "https://archive.org/about/terms/",
        "https://www.gutenberg.org/policy/",
        `https://read.example.com${textPagePath("terms", language)}`,
        `https://read.example.com${textPagePath("delete-profile", language)}`,
        "mailto:privacy@example.com",
        "mailto:kzld@cpdp.bg",
      ]),
    );
    expect(page).toContain(">privacy@example.com</a>.");
  });

  it("types out no fact of app.config.ts in its texts", () => {
    const written = JSON.stringify(texts);
    for (const fact of [APP.name, APP.domain, `\\b${String(APP.minimumAge)}\\b`]) {
      expect(written).not.toMatch(new RegExp(fact));
    }
  });
});

it("gives every language an address of its own", () => {
  expect(new Set(APP_LANGUAGES.map(privacyPath)).size).toBe(APP_LANGUAGES.length);
  // Permanent: a listing in a store names them.
  expect([privacyPath("en"), privacyPath("bg")]).toEqual(["/privacy/", "/privacy/bg/"]);
});
