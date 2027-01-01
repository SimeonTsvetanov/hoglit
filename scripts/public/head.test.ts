// What a page tells browsers, search engines and chats about itself.
import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { homePath } from "./addresses.ts";
import { renderHead } from "./head.ts";
import { COPIED_FILES } from "./site-files.ts";
import { PAGE_PATHS } from "./surfaces.ts";
import { buildSite, readFile, structuredDataOf, textOf, valuesOf } from "./test/built-site.ts";
import { WITH_SIGNS } from "./test/made-up-facts.ts";
import { fillTexts } from "./texts.ts";

const site = buildSite();
/** Every page, also one that is added later. */
const PAGES = PAGE_PATHS.map((path) => `${path.slice(1)}index.html`);
/** What differs between the languages in the head. */
const EXPECTED = {
  en: { locale: "en_GB", fonts: ["latin"] },
  bg: { locale: "bg_BG", fonts: ["cyrillic", "latin"] },
};

/** Returns what a `<meta>` of a page says. */
function metaOf(page: string, name: string): string | undefined {
  const [tag = ""] = new RegExp(`<meta (?:name|property)="${name}"[^>]*>`).exec(page) ?? [];
  return valuesOf("content", tag)[0];
}

/** Returns the title that a browser shows. */
function titleOf(page: string): string {
  return textOf(/<title>.*?<\/title>/.exec(page)?.[0] ?? "").trim();
}

describe.each(PAGES)("the head of %s", (path) => {
  const page = readFile(site, path);

  it("lets a browser load only what is ours, and run a script of ours only where the page has one", () => {
    const script = page.includes('<script type="module"') ? "; script-src &#39;self&#39;" : "";
    expect(page).toContain(
      '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; ' +
        "style-src &#39;self&#39;; img-src &#39;self&#39;; font-src &#39;self&#39;; " +
        `base-uri &#39;none&#39;; form-action &#39;none&#39;${script}" />`,
    );
  });

  it("has the one style file", () => {
    expect(page.match(/<link rel="stylesheet"[^>]*>/g)).toEqual([
      '<link rel="stylesheet" href="/site.css" />',
    ]);
  });

  it("asks search engines to stay away unless the website is built for the public", () => {
    const noindex = '<meta name="robots" content="noindex" />';
    expect(readFile(buildSite({ isPublic: false }), path)).toContain(noindex);
    expect(page).not.toContain("noindex");
  });
});

describe.each(APP_LANGUAGES)("the head of the page in %s", (language) => {
  const file = `${homePath(language).slice(1)}index.html`;
  const page = readFile(site, file);
  const address = `https://${APP.domain}${homePath(language)}`;

  it("names its language, its one address and all its languages", () => {
    expect(page).toContain(`<html lang="${language}"`);
    expect(page).toContain(`<link rel="canonical" href="${address}" />`);
    for (const [name, target] of [
      ["en", "/"],
      ["bg", "/bg/"],
      ["x-default", "/"],
    ]) {
      expect(page).toContain(
        `rel="alternate" hreflang="${String(name)}" href="https://${APP.domain}${String(target)}"`,
      );
    }
  });

  it.each([
    ["as they are", APP],
    ["with signs that HTML writes in another way", WITH_SIGNS],
  ])("has the same title and description for a search engine and a chat, %s", (_, facts) => {
    const built = readFile(buildSite({ facts }), file);
    const { title, description } = fillTexts(language, facts);
    expect([titleOf(built), metaOf(built, "og:title")]).toEqual([title, title]);
    expect([metaOf(built, "description"), metaOf(built, "og:description")]).toEqual([
      description,
      description,
    ]);
  });

  it("gives a chat its own address and language, and a picture that is on the website", () => {
    expect(metaOf(page, "og:url")).toBe(address);
    expect(metaOf(page, "og:locale")).toBe(EXPECTED[language].locale);
    const picture = metaOf(page, "og:image")?.replace(`https://${APP.domain}/`, "");
    expect(Object.keys(COPIED_FILES)).toContain(picture);
  });

  it("asks early for the letters it is written in", () => {
    const fonts = [...page.matchAll(/<link rel="preload" href="\/fonts\/([\w-]+)\.woff2"/g)];
    expect(fonts.map((match) => match[1])).toEqual(EXPECTED[language].fonts);
  });
});

it("a page describes itself, not the home page", () => {
  const { markup } = renderHead({
    facts: APP,
    language: "en",
    pathIn: (language) => `/${language}/help/`,
    isPublic: true,
    title: "Help",
    description: "How to add a book.",
    sharePictureText: "A hedgehog",
    structuredData: { "@type": "WebPage", name: "Help" },
  });
  const head = markup.replaceAll(/\s+/g, " ");
  const home = readFile(site, `${homePath("en").slice(1)}index.html`);

  expect(titleOf(head)).toBe("Help");
  expect(metaOf(head, "description")).toBe("How to add a book.");
  expect(metaOf(head, "og:image:alt")).toBe("A hedgehog");
  expect(metaOf(head, "og:url")).toBe(`https://${APP.domain}/en/help/`);
  expect(JSON.parse(structuredDataOf(head))).toEqual({ "@type": "WebPage", name: "Help" });
  expect(head).not.toContain(metaOf(home, "description"));
});
