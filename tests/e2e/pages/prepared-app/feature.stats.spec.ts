// The numbers over time as a reader meets them: the month, a day, the year and the total. How they are counted is tested beside
// the code. The name of this file is the id of the module, so it goes with the module.
import type { Locator, Page } from "@playwright/test";
import { followAttribute } from "../../support/changes.ts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { type Cell, finishedBook, knownBook, openShelf, readFor } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const months = (page: Page): Locator => page.locator('[data-screen="main.stats"]');
const titleOf = (page: Page): Locator => months(page).getByRole("heading", { level: 1 });

const DECEMBER: readonly Cell[] = [
  ...knownBook("alice", "Под игото", true),
  ...knownBook("walden", "Уолдън"),
  readFor(30, 0),
  readFor(24, 1),
  readFor(40, 1, { bookId: "walden", mode: "listen" }),
  readFor(20, 4),
  readFor(60, 40),
  finishedBook("alice", 4),
];

test("the month shows its days, and a tap on one says how long and which books", async ({
  page,
}) => {
  await openShelf(page, DECEMBER);
  await openFromMenu(page, "Твоето четене");
  await expect(titleOf(page)).toHaveText("Декември");
  const screen = months(page);
  await expect(screen).toContainText("3 от 23 дни");
  const today = screen.getByRole("button", { name: /^23 декември/ });
  await expect(today).toHaveAttribute("aria-current", "date");
  await expect(screen).toContainText(/23 декември: 30\sмин/);
  await expect(screen.getByRole("button", { name: /19 декември.*прочетена книга/ })).toBeVisible();

  await screen.getByRole("button", { name: /^22 декември/ }).click();
  await expect(screen).toContainText(/22 декември: 1\sч 4\sмин, от тях 40\sмин слушане/);
  await expect(screen).toContainText("Уолдън, Под игото");
});

test("another month comes by its button or by a swipe, but none before the first day or after today", async ({
  page,
}) => {
  await openShelf(page, DECEMBER);
  await openFromMenu(page, "Твоето четене");
  await expect(months(page).getByRole("button", { name: "Следващ месец" })).toHaveCount(0);
  const earlier = months(page).getByRole("button", { name: "Предишен месец: Ноември" });
  await earlier.click();
  await expect(titleOf(page)).toHaveText("Ноември");
  await expect(months(page)).toContainText("1 от 18 дни");
  await expect(earlier).toHaveCount(0);
  await expect(months(page).getByRole("button", { name: "Следващ месец" })).toBeFocused();

  const calendar = await months(page).getByRole("table").boundingBox();
  if (!calendar) throw new Error("The calendar is not on the page.");
  const middle = calendar.y + calendar.height / 2;
  await page.mouse.move(calendar.x + 250, middle);
  await page.mouse.down();
  await page.mouse.move(calendar.x + 80, middle, { steps: 4 });
  await page.mouse.up();
  await expect(titleOf(page)).toHaveText("Декември");
});

test("the year opens its months, and the total adds everything up", async ({ page }) => {
  await openShelf(page, DECEMBER);
  await openFromMenu(page, "Твоето четене");
  const screen = months(page);
  await screen.getByRole("button", { name: "Година" }).click();
  await expect(titleOf(page)).toHaveText("2026");
  await screen.getByRole("button", { name: /^Ноември/i }).click();
  await expect(titleOf(page)).toHaveText("Ноември");
  await expect(screen.getByRole("button", { name: "Месец", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await screen.getByRole("button", { name: "Общо" }).click();
  await expect(titleOf(page)).toHaveText("Общо");
  await expect(screen.locator("dl > div")).toContainText([
    /Време с книги2\sч 54\sмин/,
    /Четене с очи2\sч 14\sмин/,
    /Слушане40\sмин/,
    /Дни с книга4 от 41 дни/,
  ]);
});

test("a new reader sees a calendar that waits, and nothing to be sorry for", async ({ page }) => {
  await openShelf(page);
  await openFromMenu(page, "Твоето четене");
  await expect(months(page)).toContainText("Тук всеки ден с книга става точка.");
  await expect(months(page)).toContainText("от 1 ден");
  await months(page).getByRole("button", { name: "Общо" }).click();
  await expect(months(page)).toContainText("Още няма какво да се събира.");
});

test("the numbers count up to where they are, and stand there at once with less motion", async ({
  page,
}) => {
  await openShelf(page, DECEMBER);
  const counted = await followAttribute(page, "data-counting");
  await openFromMenu(page, "Твоето четене");
  const summary = months(page).locator(".stats-summary");
  await expect(summary).toContainText("3 от 23 дни"); // the whole number, from the start
  await expect(summary.locator("[data-counting]")).toHaveCount(0);
  expect((await counted()).length).toBeGreaterThan(2);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const before = await counted();
  await months(page).getByText("Общо", { exact: true }).click();
  await expect(months(page).locator(".stats-totals")).toBeVisible();
  expect(await counted()).toEqual(before);
});
