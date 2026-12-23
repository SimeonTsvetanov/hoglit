// The rules of docs/PLAN.md §9 that can be seen in the finished pages. How a page looks is checked in a browser.
import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP, type AppFacts, type Platform, type PlatformId } from "../../app.config.ts";
import { homePath, mailAddress } from "./addresses.ts";
import { lastChange } from "./change-dates.ts";
import { putReadmeHead } from "./readme.ts";
import { COPIED_FILES } from "./site-files.ts";
import {
  asShown,
  buildSite,
  DATES,
  readFile,
  structuredDataOf,
  textOf,
  valuesOf,
} from "./test/built-site.ts";
import { NOTHING_OPEN, WEB_APP_OPEN, WITH_SIGNS, withPlatform } from "./test/made-up-facts.ts";
import { fillTexts, HOME_TEXTS } from "./texts.ts";

const site = buildSite();

describe.each(APP_LANGUAGES)("the page in %s", (language) => {
  const page = readFile(site, `${language}/index.html`);

  it("needs no script and no inline style", () => {
    expect(page.match(/<script/g)).toHaveLength(1);
    expect(page).toContain('<script type="application/ld+json">');
    expect(page).not.toMatch(/\s(style|on\w+)="/);
  });

  it.each([
    ["today", APP],
    ["before the first platform is open", NOTHING_OPEN],
    ["with the web app open", WEB_APP_OPEN],
    ["with an address of two parameters", WITH_SIGNS],
  ])("loads and links only what exists, %s", (_, facts) => {
    const built = buildSite({ facts });
    const html = readFile(built, `${language}/index.html`);
    const known = new Set([
      "/site.css",
      ...[...built.keys(), ...Object.keys(COPIED_FILES)].map((path) => `/${path}`),
      ...facts.platforms.flatMap(({ state, address }) => (state === "available" ? [address] : [])),
    ]);
    const missing = [...valuesOf("href", html), ...valuesOf("src", html)].filter((target) => {
      if (target.startsWith("mailto:")) return false;
      if (target.startsWith("#")) return !html.includes(`id="${target.slice(1)}"`);
      const path = target.replace(`https://${APP.domain}/`, "/");
      return !known.has(path.startsWith("/") && path.endsWith("/") ? `${path}index.html` : path);
    });
    expect(missing).toEqual([]);
  });

  it("describes every picture and keeps its space free", () => {
    const pictures = page.match(/<img[^>]*>/g) ?? [];
    const { boat, ages } = HOME_TEXTS[language].pictures;
    expect(valuesOf("alt", page)).toEqual([boat, ages.young, ages.grown, ages.old]);
    for (const picture of pictures) expect(picture).toMatch(/width="\d+" height="\d+"/);
  });

  it("shows people every text, each under its own heading", () => {
    const facts = NOTHING_OPEN;
    const texts = fillTexts(language, facts);
    const { plans, proLines, pictures, getTheApp, questions, contacts } = texts;
    const runs = [
      [texts.description, texts.status, texts.howToGet],
      [pictures.level, "1", pictures.level, "45", pictures.level, "100"],
      [plans.heading, plans.freeHeading, ...plans.free, plans.proHeading, ...proLines, plans.note],
      [getTheApp.heading],
      ...Object.values(getTheApp.platforms).map(({ name, how }) => [name, how]),
      [texts.questionsHeading, ...questions.flatMap(({ question, answer }) => [question, answer])],
      facts.mailboxes.flatMap((mailbox) => [`${contacts[mailbox]}:`, mailAddress(facts, mailbox)]),
    ].map((run) => asShown(run.join(" ")));
    const visible = textOf(readFile(buildSite({ facts }), `${language}/index.html`));
    expect(runs.filter((run) => !visible.includes(run))).toEqual([]);
  });

  it("puts the paragraphs of a section under its own heading", () => {
    const { sections } = fillTexts(language, APP);
    for (const [id, { heading, paragraphs }] of Object.entries(sections)) {
      const [block = ""] = new RegExp(`<section[^>]*id="${id}".*?</section>`).exec(page) ?? [];
      const visible = textOf(block); // a picture may stand between the heading and the paragraphs
      expect(visible).toContain(asShown(heading));
      expect(visible).toContain(asShown(paragraphs.join(" ")));
    }
  });

  it("leads to the same page in every other language", () => {
    const [menu = ""] = /<header class="top">.*?<\/header>/.exec(page) ?? [];
    const others = APP_LANGUAGES.filter((other) => other !== language);
    expect(valuesOf("href", menu)).toEqual(others.map(homePath));
    expect(valuesOf("hreflang", menu)).toEqual(others);
  });

  it.each([
    ["today", APP],
    ["with signs that HTML writes in another way", WITH_SIGNS],
  ])("tells machines nothing that people cannot read on it, %s", (_, facts) => {
    const html = readFile(buildSite({ facts }), `${language}/index.html`);
    const texts = [
      ...structuredDataOf(html).matchAll(/"(?:text|name|description)":("(?:[^"\\]|\\.)*")/g),
    ].map((match) => asShown(String(JSON.parse(match[1] ?? '""'))));
    const visible = textOf(html.slice(html.indexOf("<body>")));
    expect(texts.length).toBeGreaterThan(5);
    expect(texts.filter((text) => !visible.includes(text))).toEqual([]);
  });
});

it.each([
  ["en", "March 2027"],
  ["bg", "март 2027"],
] as const)("the page in %s says on which day its words last changed", (language, month) => {
  const day = lastChange(DATES, homePath(language));
  expect(readFile(site, `${language}/index.html`)).toContain(
    `<time datetime="${day}">${String(Number(day.slice(-2)))} ${month}`,
  );
});

describe('the block "Get the app"', () => {
  const { platforms: names, states } = HOME_TEXTS.en.getTheApp;
  const pageOf = (facts: AppFacts): string => readFile(buildSite({ facts }), "en/index.html");
  const blockOf = (facts: AppFacts): string =>
    /<section[^>]*id="get-the-app">.*?<\/section>/.exec(pageOf(facts))?.[0] ?? "";
  const headingsOf = (html: string): readonly string[] =>
    [...html.matchAll(/<h3>.*?<\/h3>/g)].map(([heading]) => textOf(heading).trim());
  /** The part of the block about one platform. */
  const partOf = (facts: AppFacts, id: PlatformId): string =>
    blockOf(facts)
      .split("<li")
      .find((part) => headingsOf(part).includes(names[id].name)) ?? "";

  it("has every platform once, in the order of the facts", () => {
    const headings = headingsOf(blockOf(APP));
    expect(headings).toEqual(APP.platforms.map(({ id }) => names[id].name));
    expect(headings.toSorted()).toEqual(
      Object.values(names)
        .map(({ name }) => name)
        .toSorted(),
    );
  });

  it.each(
    (["web", "android", "iphone"] as const).flatMap((id): readonly Platform[] => [
      { id, state: "later" },
      { id, state: "soon", address: "https://not-yet.example.com/" },
    ]),
  )("has words and no link while $id is $state", (platform) => {
    const part = partOf(withPlatform(platform), platform.id);
    expect(textOf(part)).toContain(states[platform.state === "later" ? "later" : "soon"]);
    expect(part).not.toContain("href");
  });

  it.each(["web", "android", "iphone"] as const)("links %s when it is available", (id) => {
    const address = "https://open.example.com/";
    const facts = withPlatform({ id, state: "available", address });
    const part = partOf(facts, id);
    expect(valuesOf("href", blockOf(facts))).toEqual([address]);
    expect(textOf(part)).toContain(names[id].link);
    expect(textOf(part)).not.toContain(states.soon);
    expect(textOf(part)).not.toContain(states.later);
  });

  it("offers the free app to machines only where it can be had", () => {
    expect(structuredDataOf(pageOf(NOTHING_OPEN))).not.toMatch(/"offers"|"operatingSystem"/);
    const open = structuredDataOf(pageOf(WEB_APP_OPEN));
    expect(open).toContain(`"operatingSystem":${JSON.stringify(names.web.name)}`);
    expect(open).toContain('"offers":{"@type":"Offer","price":"0","priceCurrency":"EUR"}');
  });
});

it("the head of README.md has the state of each platform, or its address", () => {
  const headOf = (facts: AppFacts): string =>
    putReadmeHead("<!-- gen:about -->\n<!-- /gen:about -->\n", facts, fillTexts("en", facts));
  const { platforms, states } = HOME_TEXTS.en.getTheApp;
  const android = `- ${platforms.android.name}: ${states.later.toLowerCase()}\n`;
  expect(headOf(NOTHING_OPEN)).toContain(
    `- ${platforms.web.name}: ${states.soon.toLowerCase()}\n${android}`,
  );
  expect(headOf(WEB_APP_OPEN)).toContain(
    `- ${platforms.web.name}: https://app.example.com/\n${android}`,
  );
});
