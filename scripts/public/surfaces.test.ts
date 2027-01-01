// The rules of docs/PLAN.md §9 that can be seen in the finished pages. How a page looks is checked in a browser.
import { existsSync, readFileSync } from "node:fs";
import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP, type AppFacts, type Platform, type PlatformId } from "../../app.config.ts";
import { renderAppPictures } from "./app-pictures.ts";
import { homePath } from "./addresses.ts";
import { SITE_SCRIPT } from "./bundle-script.ts";
import { lastChange } from "./change-dates.ts";
import { PAGE_PATHS } from "./surfaces.ts";
import { putReadmeHead } from "./readme.ts";
import { COPIED_FILES, COPIED_FOLDERS } from "./site-files.ts";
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

/** The drawings that are cut out of the sheets of the app. */
const PICTURES = renderAppPictures((path) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"),
);

/** Returns what a page loads or links although the website does not have it. */
function findMissing(facts: AppFacts, file: string): readonly string[] {
  const built = buildSite({ facts });
  const html = readFile(built, file);
  const webApp = facts.platforms.find(({ id }) => id === "web")?.address ?? "";
  const known = new Set([
    "/site.css",
    `/${SITE_SCRIPT.path}`,
    ...[...built.keys(), ...Object.keys(COPIED_FILES), ...PICTURES.keys()].map(
      (path) => `/${path}`,
    ),
    // These two stand in the app (app/build/privacy-pages.ts).
    ...["privacy/", "privacy/bg/", "terms/", "terms/bg/"].map((path) => `${webApp}${path}`),
    ...facts.platforms.flatMap(({ state, address }) => (state === "available" ? [address] : [])),
  ]);
  return [...valuesOf("href", html), ...valuesOf("src", html)].filter((target) => {
    // The pages of other apps, as the sources of the comparison.
    if (/^(?:mailto:|https:\/\/play\.google\.com\/)/.test(target)) return false;
    const [address = "", place] = target.replace(`https://${APP.domain}/`, "/").split("#");
    const [, folder = "", name = ""] = /^\/(\w+)\/([\w-]+(?:\/[\w-]+)?\.avif)$/.exec(address) ?? [];
    const source = COPIED_FOLDERS[folder];
    if (source !== undefined) {
      return !existsSync(new URL(`../../${source}/${name}`, import.meta.url));
    }
    const path =
      address.startsWith("/") && address.endsWith("/") ? `${address}index.html` : address;
    if (path !== "" && !known.has(path)) return true;
    const there = path === "" ? html : (built.get(path.slice(1)) ?? "");
    return place !== undefined && !there.includes(`id="${place}"`);
  });
}

it.each(PAGE_PATHS)(
  "%s loads and links only what exists, and has one heading at its top",
  (path) => {
    const file = `${path.slice(1)}index.html`;
    expect(findMissing(APP, file)).toEqual([]);
    expect(readFile(site, file).match(/<h1[ >]/g)).toHaveLength(1);
  },
);

describe.each(APP_LANGUAGES)("the home page in %s", (language) => {
  const file = `${homePath(language).slice(1)}index.html`;
  const page = readFile(site, file);

  it("has the one script that leads from picture to picture, and no inline style", () => {
    expect(page.match(/<script type="module" src="\/steps\.js"><\/script>/g)).toHaveLength(1);
    expect(page.match(/<script/g)).toHaveLength(2);
    expect(page).toContain('<script type="application/ld+json">');
    expect(page).not.toMatch(/\s(style|on\w+)="/);
  });

  it.each([
    ["today", APP],
    ["with the web app open", WEB_APP_OPEN],
    ["with an address of two parameters", WITH_SIGNS],
  ])("loads and links only what exists, %s", (_, facts) => {
    expect(findMissing(facts, file)).toEqual([]);
  });

  it("keeps the space of every picture free, and describes those that show the app", () => {
    const pictures = page.match(/<img[^>]*>/g) ?? [];
    for (const picture of pictures) expect(picture).toMatch(/width="\d+" height="\d+"/);
    const { cabins, getTheApp, ending } = HOME_TEXTS[language];
    const shown = [
      ...Object.values(cabins).map(({ screen }) => screen),
      getTheApp.picture,
      ending.picture,
    ];
    const { opening } = fillTexts(language, APP);
    expect(valuesOf("alt", page).filter((alt) => alt !== "")).toEqual(
      shown.map((text) => text.replaceAll("{name}", APP.name)),
    );
    expect(valuesOf("aria-label", page)).toContain(opening.picture);
  });

  it("shows people every text, each under its own heading", () => {
    const texts = fillTexts(language, NOTHING_OPEN);
    const { opening, steps, cabins, zeros, numbers, formats, getTheApp, questions } = texts;
    const runs = [
      [...opening.lines, opening.lead, opening.button],
      ...steps.map(({ big, text }) => [big, text]),
      ...Object.values(cabins).map(({ room, heading, text, points }) => [
        ...[room, heading, text],
        ...points,
      ]),
      [zeros.heading, ...zeros.list.flatMap(({ big, text }) => ["0", big, text])],
      [formats.heading, formats.lead],
      [numbers.heading],
      ...numbers.list.map(({ text }) => [text]),
      [texts.compare.heading],
      [getTheApp.heading],
      ...Object.values(getTheApp.platforms).map(({ name, how }) => [name, how]),
      [texts.questionsHeading, ...questions.flatMap(({ question, answer }) => [question, answer])],
    ].map((run) => asShown(run.join(" ")));
    const visible = textOf(readFile(buildSite({ facts: NOTHING_OPEN }), file));
    expect(runs.filter((run) => !visible.includes(run))).toEqual([]);
  });

  it("has every number as text, for whoever cannot see its wheels turn", () => {
    const shown = [...page.matchAll(/<span class="number-text">([^<]*)<\/span>/g)];
    expect(shown.map((match) => asShown(match[1] ?? ""))).toEqual(
      fillTexts(language, APP).numbers.list.map(({ big }) => asShown(big)),
    );
    expect(page.match(/<span class="wheels" aria-hidden="true"/g)).toHaveLength(shown.length);
  });

  it("leads to the same page in every other language", () => {
    const [menu = ""] = /<header class="top".*?<\/header>/.exec(page) ?? [];
    const others = APP_LANGUAGES.filter((other) => other !== language);
    expect([...new Set(valuesOf("hreflang", menu))]).toEqual(others);
    expect(valuesOf("href", menu)).toEqual(expect.arrayContaining(others.map(homePath)));
  });

  it.each([
    ["today", APP],
    ["with signs that HTML writes in another way", WITH_SIGNS],
  ])("tells machines nothing that people cannot read on it, %s", (_, facts) => {
    const html = readFile(buildSite({ facts }), file);
    const texts = [
      ...structuredDataOf(html).matchAll(/"(?:text|name|description)":("(?:[^"\\]|\\.)*")/g),
    ].map((match) => asShown(String(JSON.parse(match[1] ?? '""'))));
    const visible = textOf(html.slice(html.indexOf("<body")));
    expect(texts.length).toBeGreaterThan(5);
    expect(texts.filter((text) => !visible.includes(text))).toEqual([]);
  });
});

it.each([
  ["en", "March 2027"],
  ["bg", "март 2027"],
] as const)("the page in %s says on which day its words last changed", (language, month) => {
  const day = lastChange(DATES, homePath(language));
  expect(readFile(site, `${homePath(language).slice(1)}index.html`)).toContain(
    `<time datetime="${day}">${String(Number(day.slice(-2)))} ${month}`,
  );
});

describe('the block "Get the app"', () => {
  const { platforms: names, states } = HOME_TEXTS.en.getTheApp;
  const pageOf = (facts: AppFacts): string => readFile(buildSite({ facts }), "index.html");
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
    expect(textOf(part)).toContain(names[id].link.replace("{name}", APP.name));
    expect(part).not.toContain("platform-state");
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
