// Reading that is kept already when the prepared app opens, for the specs of the hedgehog and of the months.
import { CABINS, COMPANION_NAME, COMPANION_NAME_ID, VOYAGE, VOYAGE_ID } from "@app/core/companion";
import { BOOK, EDITION } from "@app/core/library";
import { INTERNAL_ID, type SessionMode } from "@app/core/contracts";
import { FACT, SESSION } from "@app/core/sessions";
import type { WindowShape } from "@app/platform/window";
import type { Locator, Page } from "@playwright/test";
import { PHONE, setWindow } from "../../support/windows.ts";
import { expect } from "../../support/test.ts";

/** One record of the storage, under its key. */
export type Cell = readonly [key: string, record: Readonly<Record<string, unknown>>];

/** In milliseconds. */
export const HOUR = 3_600_000;
/** In milliseconds. */
export const DAY = 24 * HOUR;
/** 2026-12-23, 20:00 in Sofia. */
export const EVENING = Date.UTC(2026, 11, 23, 18);
const PLACE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

const cellOf = (kind: string, record: Readonly<Record<string, unknown>>): Cell => [
  `${INTERNAL_ID}:${kind}:${String(record["id"])}`,
  record,
];

const momentOf = (daysAgo: number) => {
  const at = EVENING - daysAgo * DAY;
  return {
    at,
    day: new Date(at).toISOString().slice(0, 10),
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
  };
};

/** A session at eight in the evening, so many days before 2026-12-23, read in "alice" when nothing else is said. */
export function readFor(
  minutes: number,
  daysAgo: number,
  {
    bookId = "alice",
    mode = "read",
  }: { readonly bookId?: string; readonly mode?: SessionMode } = {},
): Cell {
  const { at, ...localTime } = momentOf(daysAgo);
  return cellOf(SESSION.name, {
    id: `s${String(daysAgo)}-${bookId}-${mode}`,
    version: SESSION.version,
    editionId: `${bookId}-edition`,
    mode,
    startedAt: at,
    endedAt: at + minutes * 60_000,
    ...localTime,
    activeSeconds: minutes * 60,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words: mode === "read" ? minutes * 200 : 0,
    wordSeconds: mode === "read" ? minutes * 60 : 0,
    audioSeconds: mode === "read" ? 0 : minutes * 60,
    playbackSpeed: mode === "read" ? null : 1,
    appVersion: "0.1.0",
  });
}

/** The fact that a book was finished. */
export function finishedBook(bookId: string, daysAgo: number): Cell {
  return cellOf(FACT.name, {
    id: `finished-${bookId}-${String(daysAgo)}`,
    version: FACT.version,
    what: "book.finished",
    ...momentOf(daysAgo),
    details: { bookId },
  });
}

/** A book that has left the shelf again: its title stays with what was read in it. */
export function knownBook(id: string, title: string, isFinished = false): readonly Cell[] {
  return [
    cellOf(BOOK.name, {
      id,
      version: BOOK.version,
      title,
      authors: [],
      addedAt: 0,
      isOnShelf: false,
      isFinished,
    }),
    cellOf(EDITION.name, {
      id: `${id}-edition`,
      version: EDITION.version,
      bookId: id,
      medium: "text",
      format: "epub",
      outline: { countingRule: 1, chapters: [{ characters: 10_000, words: 2_000 }], contents: [] },
    }),
  ];
}

/** As `feature.onboarding` keeps it: whoever has done the first run begins on the shelf. */
export const FIRST_RUN_DONE: Cell = cellOf("firstRun", { id: "app", version: 17, isDone: true });

/** The name that the reader has given the hedgehog. With one, a tap on it leads into its room at once. */
export const namedAs = (name: string): Cell => [
  `${INTERNAL_ID}:${COMPANION_NAME.name}:${COMPANION_NAME_ID}`,
  { id: COMPANION_NAME_ID, version: COMPANION_NAME.version, name },
];

/** Who has been on board before: the ship tells nothing, neither its story nor of a new cabin. */
export const KNOWS_THE_SHIP: Cell = cellOf(VOYAGE.name, {
  id: VOYAGE_ID,
  version: VOYAGE.version,
  level: 1,
  cabins: CABINS.length,
});

/** The shelf of the prepared app. */
export const shelfOf = (page: Page): Locator => page.locator('[data-screen="main.shelf"]');

/**
 * Opens the shelf, at nine in the evening of 2026-12-23 when nothing else is said, for a reader for whom these records are kept.
 * Who comes on board has been there before, unless the records say otherwise.
 *
 * A test that opens a book needs `at: "now"`: a fixed time is a script in every frame, and the frame of a book refuses each.
 */
export async function openShelf(
  page: Page,
  cells: readonly Cell[] = [],
  {
    at = EVENING + HOUR,
    window = PHONE,
  }: { readonly at?: number | "now"; readonly window?: WindowShape } = {},
): Promise<void> {
  if (at !== "now") await page.clock.setFixedTime(at);
  await setWindow(page, window);
  await page.goto("/prepared-app/#main.shelf");
  await expect(shelfOf(page)).toBeAttached();
  await page.evaluate(
    (all) => {
      for (const [key, record] of all) sessionStorage.setItem(key, JSON.stringify(record));
    },
    [FIRST_RUN_DONE, KNOWS_THE_SHIP, ...cells],
  );
  await page.reload();
}
