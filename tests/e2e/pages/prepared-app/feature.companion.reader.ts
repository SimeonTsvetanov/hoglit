// A reader who has read before, for the specs of the hedgehog: the records that lie in the storage before the app starts.
import { INTERNAL_ID } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import type { WindowShape } from "@app/platform/window";
import { expect, type Locator, type Page } from "@playwright/test";
import { PHONE, setWindow } from "../../support/windows.ts";

/** The screen of the hedgehog. */
export const hedgehog = (page: Page): Locator => page.locator('[data-screen="companion.home"]');
/** The shelf. */
export const shelf = (page: Page): Locator => page.locator('[data-screen="main.shelf"]');

/** A record as it lies in the storage of the browser. */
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

/** A session at eight in the evening, so many days before {@link EVENING}. */
export function readFor(minutes: number, daysAgo: number): Cell {
  const startedAt = EVENING - daysAgo * DAY;
  const id = `s${String(daysAgo)}`;
  const record = {
    id,
    version: SESSION.version,
    editionId: "alice",
    mode: "read",
    startedAt,
    endedAt: startedAt + minutes * 60_000,
    day: new Date(startedAt).toISOString().slice(0, 10),
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    activeSeconds: minutes * 60,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words: minutes * 200,
    wordSeconds: minutes * 60,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.1.0",
  };
  return [`${INTERNAL_ID}:${SESSION.name}:${id}`, record];
}

/** As `feature.onboarding` keeps it: whoever has done the first run begins on the shelf. */
const FIRST_RUN_DONE: Cell = [
  `${INTERNAL_ID}:firstRun:app`,
  { id: "app", version: 3, isDone: true },
];

/** Opens the shelf of a reader for whom these records are kept. */
export async function openShelf(
  page: Page,
  cells: readonly Cell[] = [],
  {
    at = EVENING + HOUR,
    window = PHONE,
  }: { readonly at?: number; readonly window?: WindowShape } = {},
): Promise<void> {
  await page.clock.setFixedTime(at);
  await setWindow(page, window);
  await page.goto("/prepared-app/#main.shelf");
  await expect(shelf(page)).toBeAttached();
  await page.evaluate(
    (all) => {
      for (const [key, record] of all) sessionStorage.setItem(key, JSON.stringify(record));
    },
    [FIRST_RUN_DONE, ...cells],
  );
  await page.reload();
}

/** Goes from the shelf through the room to the screen of a hedgehog that has a name. */
export async function openHome(page: Page, button: string): Promise<void> {
  await shelf(page).getByRole("button", { name: button }).click();
  await page
    .locator('[data-screen="companion.room"]')
    .getByRole("button", { name: button })
    .click();
}
