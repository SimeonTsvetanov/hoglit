// The files that search engines and assistants ask for by name.
import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { PAGE_PATHS } from "./surfaces.ts";
import { buildSite, DATES, readFile } from "./test/built-site.ts";
import { NOTHING_OPEN, WEB_APP_OPEN } from "./test/made-up-facts.ts";
import { fillTexts } from "./texts.ts";

const site = buildSite();

it("robots.txt lets everyone in and names the sitemap", () => {
  expect(site.get("robots.txt")).toBe(
    `User-agent: *\nAllow: /\n\nSitemap: https://${APP.domain}/sitemap.xml\n`,
  );
});

it("sitemap.xml has every page with the day its own words changed", () => {
  const entries = [
    ...readFile(site, "sitemap.xml").matchAll(/<loc>([^<]*)<\/loc> <lastmod>([^<]*)</g),
  ];
  expect(PAGE_PATHS).toEqual(expect.arrayContaining(["/en/", "/bg/"]));
  expect(entries.map(([, address, day]) => [address, day])).toEqual(
    PAGE_PATHS.map((path) => [`https://${APP.domain}${path}`, DATES[path]?.changedOn]),
  );
});

describe("llms.txt", () => {
  const texts = fillTexts("en", NOTHING_OPEN);
  const llms = buildSite({ facts: NOTHING_OPEN }).get("llms.txt") ?? "";

  it("begins with the name and the description", () => {
    expect(llms.startsWith(`# ${APP.name}\n\n> ${texts.description}\n\n`)).toBe(true);
  });

  it("leaves out nothing that the page says about the app", () => {
    const lines = [
      texts.status ?? "",
      ...Object.values(texts.sections).flatMap(({ heading, paragraphs }) => [
        `**${heading}**`,
        ...paragraphs,
      ]),
      ...[...texts.plans.free, ...texts.proLines].map((line) => `- ${line}`),
      texts.plans.note,
      ...texts.questions.map(({ question, answer }) => `${question} ${answer}`),
    ];
    const written = llms.split("\n");
    expect(lines.filter((line) => !written.includes(line))).toEqual([]);
  });

  it("says of each platform whether it can be had", () => {
    const { platforms, states } = texts.getTheApp;
    const [soon, later] = [states.soon.toLowerCase(), states.later.toLowerCase()];
    expect(llms).toContain(
      `- ${platforms.web.name}: ${soon}\n- ${platforms.android.name}: ${later}\n- ${platforms.iphone.name}: ${soon}\n`,
    );
    expect(buildSite({ facts: WEB_APP_OPEN }).get("llms.txt")).toContain(
      `- ${platforms.web.name}: https://app.example.com/\n`,
    );
  });

  it("has one heading, above links to the page in every language, as the format asks", () => {
    const [, links, ...others] = llms.split(/^## .*\n\n/m);
    expect(others).toEqual([]);
    expect(links?.trimEnd().split("\n")).toEqual(
      APP_LANGUAGES.map(
        (language) => expect.stringContaining(`](https://${APP.domain}/${language}/)`) as string,
      ),
    );
  });
});

it("the page at / leads on to the English one, and offers every language to a browser that stays", () => {
  const page = readFile(site, "index.html");
  expect(page).toContain('<meta http-equiv="refresh" content="0; url=/en/" />');
  expect(page).toContain(`<link rel="canonical" href="https://${APP.domain}/en/" />`);
  for (const language of APP_LANGUAGES) expect(page).toContain(`href="/${language}/"`);
});
