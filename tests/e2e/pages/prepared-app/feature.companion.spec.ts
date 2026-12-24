// The hedgehog as a reader meets it: from the shelf to its screen, its name, and the numbers. Which numbers, and how they are
// counted, is tested beside the code. The name of this file is the id of the module, so it goes with the module.
import { COMPANION_NAME, EARLIER_GROWTH } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import { FACT, SESSION } from "@app/core/sessions";
import type { Locator, Page } from "@playwright/test";
import { PHONE, setWindow } from "../../support/windows.ts";
import { expect, test } from "../../support/test.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const hedgehog = (page: Page): Locator => page.locator('[data-screen="main.companion"]');
const shelf = (page: Page): Locator => page.locator('[data-screen="main.shelf"]');

type Cell = readonly [key: string, record: Readonly<Record<string, unknown>>];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** 2026-12-23, 20:00 in Sofia. */
const EVENING = Date.UTC(2026, 11, 23, 18);
const PLACE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

/** A session at eight in the evening, so many days before {@link EVENING}. */
function readFor(minutes: number, daysAgo: number): Cell {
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
async function openShelf(page: Page, cells: readonly Cell[] = []): Promise<void> {
  await page.clock.setFixedTime(EVENING + HOUR);
  await setWindow(page, PHONE);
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

const factsKept = (page: Page): Promise<readonly string[]> =>
  page.evaluate(
    (prefix) =>
      Object.entries(sessionStorage)
        .filter(([key]) => key.startsWith(prefix))
        .map(([, text]) => String(text)),
    `${INTERNAL_ID}:${FACT.name}:`,
  );

test("a new reader finds the hedgehog on the shelf, names it, and later gives it another name", async ({
  page,
}) => {
  await openShelf(page);
  await shelf(page).getByRole("button", { name: "Твоят таралеж, ниво 1" }).click();
  const screen = hedgehog(page);
  await expect(screen.getByRole("heading", { level: 1 })).toHaveText("Твоят таралеж");
  await expect(screen.getByRole("img", { name: "Таралеж с книга" })).toBeVisible();
  await expect(screen).toContainText("Още около 4 мин четене до ниво 2.");
  await expect(screen).toContainText("Отвори книга и почети минута-две.");
  await expect(screen.locator("dl")).toHaveCount(0);

  const field = screen.getByRole("textbox", { name: "Как да го наречем?" });
  await expect(field).toHaveValue("Бодли");
  await field.fill("   ");
  await field.press("Enter");
  await expect(screen.getByRole("alert")).toHaveText("Напиши поне една буква.");
  await field.fill(" Бодли ");
  await screen.getByRole("button", { name: "Запази името" }).click();
  await expect(screen.getByRole("heading", { level: 1 })).toHaveText("Бодли");
  await expect(field).toHaveCount(0);

  const rename = screen.getByRole("button", { name: "Смени името" });
  await expect(rename).toBeFocused();
  await rename.click();
  await field.fill("Гошо");
  await field.press("Enter");
  await expect(screen.getByRole("heading", { level: 1 })).toHaveText("Гошо");
  const facts = await factsKept(page);
  expect(facts.filter((text) => text.includes('"companion.renamed"'))).toHaveLength(2);

  await page.reload();
  await expect(hedgehog(page).getByRole("heading", { level: 1 })).toHaveText("Гошо");
  await page.goBack();
  await expect(shelf(page).getByRole("button", { name: "Гошо, ниво 1" })).toBeVisible();
});

test("who has read sees the level and the numbers, and the others on demand", async ({ page }) => {
  await openShelf(page, [
    readFor(35, 0),
    readFor(70, 1),
    ...[9, 10, 11].map((daysAgo) => readFor(20, daysAgo)),
    [`${INTERNAL_ID}:${COMPANION_NAME.name}:app`, { id: "app", version: 13, name: "Бодли" }],
  ]);
  await shelf(page).getByRole("button", { name: "Бодли, ниво 6" }).click();
  const screen = hedgehog(page);
  await expect(screen).toContainText("Ниво 6");
  await expect(screen).toContainText("Таралежче бебе");
  const numbers = screen.locator("dl > div");
  await expect(numbers).toHaveText([
    /^Днес35 мин$/,
    /^Тази седмица1 ч 45 мин$/,
    "Поредни дни2",
    "Дни с книга5",
    /^Общо време2 ч 45 мин$/,
    /^Страници/,
    /^Най-много за един ден1 ч 10 мин$/,
  ]);
  await screen.getByRole("button", { name: "Още числа" }).click();
  await expect(numbers).toHaveCount(10);
  await expect(screen).toContainText("Най-много поредни дни");
  await screen.getByRole("button", { name: "По-малко числа" }).click();
  await expect(numbers).toHaveCount(7);
});

test("who stayed away finds the hedgehog asleep on top of the menu, and a tap leads to it", async ({
  page,
}) => {
  await openShelf(page, [readFor(20, 30)]);
  await shelf(page).getByRole("button", { name: "Меню" }).click();
  const menu = page.locator('[data-screen="sheet.menu"]');
  const inMenu = menu.getByRole("button", { name: "здраве 20 от 100. Спи и те чака с книга." });
  await expect(inMenu).toBeVisible();
  // It looks out over the edge of the panel.
  const top = async (one: Locator): Promise<number> => (await one.boundingBox())?.y ?? Number.NaN;
  await expect
    .poll(
      async () => (await top(menu.locator(".sheet-panel"))) - (await top(inMenu.locator("img"))),
    )
    .toBeGreaterThan(20);
  await inMenu.click();
  await expect(menu).toHaveCount(0);
  await expect(hedgehog(page)).toContainText("Спи и те чака с книга.");
  await expect(hedgehog(page)).toContainText("Ниво");
  // The bar ends where the line below it ends, and does not run out of the page.
  const right = async (one: Locator): Promise<number> => {
    const box = await one.boundingBox();
    return box === null ? Number.NaN : box.x + box.width;
  };
  const line = hedgehog(page).locator(".companion-health-line");
  expect(await right(line.locator("svg").last())).toBeCloseTo(await right(line.locator("p")), 0);
});

test("an old hedgehog has its own drawing, and nothing rocks for who asked for less motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, [
    [
      `${INTERNAL_ID}:${EARLIER_GROWTH.name}:app`,
      { id: "app", version: EARLIER_GROWTH.version, tenths: 552_050, days: 1_803 },
    ],
  ]);
  await shelf(page)
    .getByRole("button", { name: /ниво 100,/ })
    .click();
  const screen = hedgehog(page);
  await expect(screen).toContainText("Стар мъдрец");
  await expect(screen).toContainText("Звезди: 1");
  await expect(screen.locator("img").last()).toHaveAttribute("src", /hedgehog-old/);
  const running = await screen.evaluate(
    (element) => element.getAnimations({ subtree: true }).length,
  );
  expect(running).toBe(0);
});

test("a device that refuses to write says so, and keeps what was typed", async ({ page }) => {
  await page.goto("/prepared-app/?storage=unwritable#main.companion");
  const field = hedgehog(page).getByRole("textbox");
  await field.fill("Гошо");
  await field.press("Enter");
  await expect(hedgehog(page).getByRole("alert")).toBeVisible();
  await expect(field).toHaveValue("Гошо");
});

test("without the module the shelf has no such button", async ({ page }) => {
  await page.goto("/prepared-app/?without=feature.companion#main.shelf");
  await expect(shelf(page).getByRole("button", { name: "Меню" })).toBeVisible();
  await expect(shelf(page).getByRole("button", { name: /ниво/ })).toHaveCount(0);
});
