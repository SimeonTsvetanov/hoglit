// The files that search engines and assistants ask for by name: robots.txt, sitemap.xml and llms.txt.
import { APP_LANGUAGES } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { renderBullets } from "../shared/markdown.ts";
import { homePath, siteAddress, type SitePath, subPath } from "./addresses.ts";
import { lastChange, type ChangeDates } from "./change-dates.ts";
import { listPlatforms } from "./get-the-app.ts";
import { escapeText } from "./html.ts";
import { LANGUAGES } from "./languages.ts";
import type { FilledTexts } from "./texts.ts";

/**
 * Returns `robots.txt`: every crawler may read everything.
 *
 * @remarks
 * A test build says the same. A crawler that may not read a page never sees its `noindex`, and may list the address.
 */
export function renderRobots(facts: AppFacts): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteAddress(facts, "/sitemap.xml")}\n`;
}

/** What the sitemap is made from. */
export interface SitemapSources {
  readonly facts: AppFacts;
  /** Every page a search engine should know. */
  readonly paths: readonly SitePath[];
  readonly dates: ChangeDates;
}

/** Returns `sitemap.xml`: every page with the day its words last changed, never the day of the build. */
export function renderSitemap({ facts, paths, dates }: SitemapSources): string {
  const pages = paths.map((path) => {
    const address = escapeText(siteAddress(facts, path));
    return `  <url>\n    <loc>${address}</loc>\n    <lastmod>${lastChange(dates, path)}</lastmod>\n  </url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages,
    "</urlset>\n",
  ].join("\n");
}

/**
 * Returns `llms.txt` (llmstxt.org): what the page says, as plain text for an assistant, then the links.
 *
 * @remarks
 * The format allows headings only above lists of links, so what stands under a heading on the page follows a line in
 * bold here.
 */
export function renderLlms(facts: AppFacts, texts: FilledTexts): string {
  const { opening, cabins, zeros, formats, compare, getTheApp, questions, frame } = texts;
  const { language } = texts;
  const link = (name: string, path: SitePath): string => `[${name}](${siteAddress(facts, path)})`;
  const parts = [
    `# ${facts.name}`,
    `> ${opening.lead}`,
    ...Object.values(cabins).flatMap(({ heading, text, points }) => [
      `**${heading}**`,
      text,
      renderBullets(points),
    ]),
    `**${zeros.heading}**\n\n${renderBullets(zeros.list.map(({ big, text }) => `0 ${big}. ${text}`))}`,
    `**${formats.heading}**\n\n${formats.lead}`,
    renderBullets(
      Object.entries(facts.formats).map(
        ([kind, names]) =>
          `${formats.groups[kind as keyof typeof facts.formats]}: ${names.join(", ")}`,
      ),
    ),
    formats.protection,
    `**${compare.heading}**\n\n${compare.lead} ${compare.source}`,
    `**${getTheApp.heading}**\n\n${renderBullets(listPlatforms(facts, texts))}`,
    ...questions.map(({ question, answer }) => `**${question}** ${answer}`),
    `## Pages\n\n${renderBullets([
      ...APP_LANGUAGES.map((each) => link(LANGUAGES[each].ownName, homePath(each))),
      link(frame.pages.compare, subPath("compare", language)),
      link(frame.pages.formats, subPath("formats", language)),
      link(frame.pages.help, subPath("help", language)),
      link(frame.pages.news, subPath("whats-new", language)),
    ])}`,
  ];
  return `${parts.join("\n\n")}\n`;
}
