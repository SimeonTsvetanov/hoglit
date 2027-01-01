// The list of public surfaces. What each one says is decided in the files beside this one; main.ts reads and writes.
import { APP_LANGUAGES, type AppLanguage, privacyPath, textPagePath } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { DEFAULT_LANGUAGE, homePath, type SitePath } from "./addresses.ts";
import {
  DATES_FILE,
  lastChange,
  renderDates,
  updateDates,
  type ChangeDates,
} from "./change-dates.ts";
import { renderLlms, renderRobots, renderSitemap } from "./crawl-files.ts";
import type { PageSources } from "./head.ts";
import { renderHomePage } from "./home-page.ts";
import { renderPrivacyPage } from "./privacy-page.ts";
import { putReadmeHead, README } from "./readme.ts";
import { renderLostPage } from "./lost-page.ts";
import { SUB_PAGES } from "./sub-pages.ts";
import { renderStoreTexts } from "./store-texts.ts";
import { renderTextPage, TEXT_PAGE_IDS } from "./text-pages.ts";
import { fillTexts } from "./texts.ts";

/** Path → text. */
export type Files = ReadonlyMap<string, string>;

/** What the files kept in the repository are made from. */
export interface KeptSources {
  readonly facts: AppFacts;
  readonly readme: string;
  readonly dates: ChangeDates;
  /** The day a changed page gets: `2026-12-23`. */
  readonly today: string;
}

/** What the website is made from. */
export interface SiteSources {
  readonly facts: AppFacts;
  readonly dates: ChangeDates;
  /** Whether search engines may list the pages. */
  readonly isPublic: boolean;
}

/** A page of the website, in every language. */
interface Page {
  readonly pathIn: (language: AppLanguage) => SitePath;
  readonly render: (page: PageSources) => string;
}

/** What all the pages together are made from. */
interface PageListSources {
  readonly facts: AppFacts;
  readonly isPublic: boolean;
  /** Returns the day a page last changed. */
  readonly changedOn: (path: SitePath) => string;
}

/** The pages. The files, the days of their last change and the sitemap follow from this list. */
const PAGES: readonly Page[] = [{ pathIn: homePath, render: renderHomePage }, ...SUB_PAGES];

/** The path of every page in every language. */
export const PAGE_PATHS: readonly SitePath[] = PAGES.flatMap(({ pathIn }) =>
  APP_LANGUAGES.map(pathIn),
);

/** Stands in for the day while the fingerprint of a page is taken: the day itself is no change. */
const NO_DAY = "2000-01-01";

/**
 * Returns the public files that are kept in the repository, by their path from its root: the head of README.md, the store
 * texts, and the day each page last changed.
 *
 * @throws ExpectedFailure when a store text is too long, or a text does not fit the facts.
 */
export function renderKeptFiles({ facts, readme, dates, today }: KeptSources): Files {
  const pages = new Map([
    ...renderPages({ facts, isPublic: true, changedOn: () => NO_DAY }),
    // Not of the website: the app has these at their paths. Their days are kept in the same way, so they stand in the same file.
    ...APP_LANGUAGES.map(
      (language) =>
        [privacyPath(language), renderPrivacyPage({ facts, language, changedOn: NO_DAY })] as const,
    ),
    ...TEXT_PAGE_IDS.flatMap((page) =>
      APP_LANGUAGES.map(
        (language) =>
          [
            textPagePath(page, language),
            renderTextPage({ page, facts, language, changedOn: NO_DAY }),
          ] as const,
      ),
    ),
  ]);
  return new Map([
    [README, putReadmeHead(readme, facts, fillTexts(DEFAULT_LANGUAGE, facts))],
    ...APP_LANGUAGES.flatMap((language) => renderStoreTexts(facts, fillTexts(language, facts))),
    [DATES_FILE, renderDates(updateDates(pages, dates, today))],
  ]);
}

/** Returns the website, by the path of each file from its root. Styles, fonts and pictures are copied by main.ts. */
export function renderSite({ facts, dates, isPublic }: SiteSources): Files {
  const pages = renderPages({ facts, isPublic, changedOn: (path) => lastChange(dates, path) });
  return new Map([
    ["404.html", renderLostPage(facts)],
    ...[...pages].map(([path, page]) => [`${path.slice(1)}index.html`, page] as const),
    ["robots.txt", renderRobots(facts)],
    ["sitemap.xml", renderSitemap({ facts, paths: PAGE_PATHS, dates })],
    ["llms.txt", renderLlms(facts, fillTexts(DEFAULT_LANGUAGE, facts))],
  ]);
}

/** Returns every page in every language, by its path on the website. */
function renderPages({
  facts,
  isPublic,
  changedOn,
}: PageListSources): ReadonlyMap<SitePath, string> {
  return new Map(
    PAGES.flatMap(({ pathIn, render }) =>
      APP_LANGUAGES.map((language) => {
        const path = pathIn(language);
        return [path, render({ facts, language, pathIn, isPublic, changedOn: changedOn(path) })];
      }),
    ),
  );
}
