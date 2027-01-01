// The files that search engines and assistants ask for by name.
import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { homePath } from "./addresses.ts";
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
  expect(PAGE_PATHS).toEqual(expect.arrayContaining(["/", "/bg/", "/compare/", "/bg/compare/"]));
  expect(entries.map(([, address, day]) => [address, day])).toEqual(
    PAGE_PATHS.map((path) => [`https://${APP.domain}${path}`, DATES[path]?.changedOn]),
  );
});

describe("llms.txt", () => {
  const texts = fillTexts("en", NOTHING_OPEN);
  const llms = buildSite({ facts: NOTHING_OPEN }).get("llms.txt") ?? "";

  it("begins with the name and the sentence that opens the page", () => {
    expect(llms.startsWith(`# ${APP.name}\n\n> ${texts.opening.lead}\n\n`)).toBe(true);
  });

  it("leaves out nothing that the page says about the app", () => {
    const { cabins, zeros, formats, compare, questions } = texts;
    const lines = [
      ...Object.values(cabins).flatMap(({ heading, text, points }) => [
        `**${heading}**`,
        text,
        ...points.map((point) => `- ${point}`),
      ]),
      ...zeros.list.map(({ big, text }) => `- 0 ${big}. ${text}`),
      formats.lead,
      formats.protection,
      `${compare.lead} ${compare.source}`,
      ...questions.map(({ question, answer }) => `**${question}** ${answer}`),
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

  it("has one heading, above links to pages of the website, as the format asks", () => {
    const [, links = "", ...others] = llms.split(/^## .*\n\n/m);
    expect(others).toEqual([]);
    const paths = [...links.matchAll(/^- \[[^\]]+\]\(https:\/\/([^/]+)(\/[^)]*)\)$/gm)];
    expect(paths).toHaveLength(links.trimEnd().split("\n").length);
    expect(paths.every(([, domain]) => domain === APP.domain)).toBe(true);
    expect(paths.map(([, , path]) => path)).toEqual(
      expect.arrayContaining(APP_LANGUAGES.map(homePath)),
    );
    expect(PAGE_PATHS).toEqual(expect.arrayContaining(paths.map(([, , path]) => path)));
  });
});
