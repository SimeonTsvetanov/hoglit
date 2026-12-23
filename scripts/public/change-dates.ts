// The day on which the words of each page last changed, for sitemap.xml and the foot of the page. A date that people type
// is soon wrong and the date of the build is a lie, so the generator keeps a fingerprint of the words beside the day.
import { createHash } from "node:crypto";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isObject, parseObject } from "../shared/json.ts";

/** Where the days are kept. Written by `pnpm public:write`. */
export const DATES_FILE = "site/change-dates.json";

/** The day and the words it belongs to. */
interface PageChange {
  /** `2026-12-23` */
  readonly changedOn: string;
  readonly fingerprint: string;
}

/** Each page's last change, by its path: `/en/`. */
export type ChangeDates = Readonly<Record<string, PageChange>>;

/**
 * Returns the days for the pages as they are now: a page whose words are the same keeps its day, any other gets today.
 *
 * @param pages - Path → HTML. The part of the page that shows the day must be the same every time.
 */
export function updateDates(
  pages: ReadonlyMap<string, string>,
  known: ChangeDates,
  today: string,
): ChangeDates {
  return Object.fromEntries(
    [...pages].map(([path, page]) => {
      const fingerprint = takeFingerprint(page);
      const before = known[path];
      return [
        path,
        before?.fingerprint === fingerprint ? before : { changedOn: today, fingerprint },
      ];
    }),
  );
}

/** Reads the kept days. A page without a usable line counts as new, so that a broken file repairs itself. */
export function parseDates(text: string): ChangeDates {
  const source = { name: DATES_FILE, nextStep: "delete it and run `pnpm public:write`" };
  return Object.fromEntries(
    Object.entries(parseObject(text, source)).flatMap(([path, change]) =>
      isPageChange(change) ? [[path, change]] : [],
    ),
  );
}

/**
 * Returns the day the words of a page last changed.
 *
 * @throws {@link ExpectedFailure} when no day is kept for the page.
 */
export function lastChange(dates: ChangeDates, path: string): string {
  const change = dates[path];
  if (change !== undefined) return change.changedOn;
  throw new ExpectedFailure(`${DATES_FILE} knows no page ${path}: run \`pnpm public:write\`.`);
}

/** Returns the text of the file. */
export function renderDates(dates: ChangeDates): string {
  return `${JSON.stringify(dates, null, 2)}\n`;
}

function isPageChange(value: unknown): value is PageChange {
  return (
    isObject(value) &&
    typeof value["changedOn"] === "string" &&
    isDay(value["changedOn"]) &&
    typeof value["fingerprint"] === "string"
  );
}

/** Says whether a text is a day of the calendar: `2026-02-30` is written like one and is none. */
function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = Date.parse(text);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(text);
}

/**
 * Only words count: what a person reads, and what a person who cannot see a picture hears about it. Another class name or
 * space in the markup is no change for a reader, and neither is one in the data for machines.
 */
function takeFingerprint(page: string): string {
  const words = page
    .replaceAll(/<script[^>]*>.*?<\/script>/gs, " ")
    .replaceAll(/<img[^>]*\balt="([^"]*)"[^>]*>/g, " $1 ")
    .replaceAll(/<[^>]*>/g, " ")
    .replaceAll(/\s+/g, " ");
  return createHash("sha256").update(words).digest("hex").slice(0, 16);
}
