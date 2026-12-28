// The room of the hedgehog as a reader meets it: the ways in and out, the things that come near, and where they lead. Which
// numbers they show, and where they stand, is tested beside the code. The gifts have a file of their own.
import { COMPANION_NAME } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD } from "../../support/windows.ts";
import { hedgehog, openHome } from "./feature.companion.reader.ts";
import { WALL_BY_THE_WINDOW } from "./in-room.ts";
import {
  type Cell,
  DAY,
  EVENING,
  HOUR,
  openShelf,
  readFor,
  shelfOf as shelf,
} from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

const room = (page: Page): Locator => page.locator('[data-screen="companion.room"]');
const thing = (page: Page, name: RegExp): Locator => room(page).getByRole("button", { name });

/** Opens the app anew with these screens. Another address after the # alone would load nothing, so it leaves the app first. */
async function openAt(page: Page, screens: string): Promise<void> {
  await page.goto("about:blank");
  await page.goto(`/prepared-app/#${screens}`);
}

/** A book on the shelf, open last an hour ago. */
function shelve(id: string, title: string, medium: "text" | "audio"): readonly Cell[] {
  const edition = `${id}-edition`;
  const cellOf = (kind: string, of: string): string => `${INTERNAL_ID}:${kind}:${of}`;
  const recording = {
    seconds: 3_600,
    chapters: [],
    parts: [{ from: 0, to: 100, mediaType: "audio/mpeg", seconds: 3_600 }],
  };
  const locator = {
    chapter: 0,
    charactersBefore: 0,
    countingRule: 1,
    around: { before: "", after: "" },
    progress: 0.4,
  };
  return [
    [
      cellOf(BOOK.name, id),
      {
        id,
        version: BOOK.version,
        title,
        authors: [],
        addedAt: EVENING - 9 * DAY,
        isOnShelf: true,
        isFinished: false,
      },
    ],
    [
      cellOf(EDITION.name, edition),
      {
        id: edition,
        version: EDITION.version,
        bookId: id,
        medium,
        format: medium === "text" ? "epub" : "mp3",
        ...(medium === "audio" && { recording }),
      },
    ],
    [
      cellOf(PLACE.name, edition),
      { id: edition, version: PLACE.version, locator, movedAt: EVENING - HOUR },
    ],
  ];
}

const READER: readonly Cell[] = [
  readFor(35, 0),
  readFor(70, 1),
  readFor(20, 5),
  [`${INTERNAL_ID}:${COMPANION_NAME.name}:app`, { id: "app", version: 13, name: "Бодли" }],
  ...shelve("alice", "Алиса", "text"),
  ...shelve("dick", "Моби Дик", "audio"),
];

test("a tap on the hedgehog leads into its room, wherever it stands, and one tap leads out", async ({
  page,
}) => {
  await openShelf(page, READER);
  // From the shelf into the room, from its name there to all that was read, and back in.
  await openHome(page, "Бодли");
  await hedgehog(page)
    .getByRole("button", { name: /^Таралеж с книга/ })
    .click();
  await expect(room(page).getByRole("heading", { level: 1 })).toHaveText("Бодли");
  // The room was open already: the focus is where the reader left it.
  await expect(thing(page, /^Бодли, ниво \d+, \d+ (от \d+ )?мин днес\./)).toBeFocused();
  await thing(page, /^Гушни таралежа$/).click();
  await expect(room(page).getByRole("status")).toHaveText("Мррр… Таралежите мъркат ли?");
  await thing(page, /^Затвори$/).click();
  await expect(room(page)).toHaveCount(0);
  await expect(hedgehog(page).getByRole("heading", { level: 1 })).toHaveText("Бодли");
});

test("every thing says its name and its number, and has its words when it is near", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // so that the test need not wait for ten ways there and back
  await openShelf(page, READER);
  await shelf(page).getByRole("button", { name: "Меню" }).click();
  await page.getByRole("button", { name: "Корабът", exact: true }).click();
  const panel = room(page).locator(".room-panel");
  const things = [
    [/^Календар: 3 дни с книга$/, "2 ч 5 мин през декември."],
    [/^Библиотека: 2 книги на рафта$/, "тя си слага златна лента"],
    [/^Часовник: Тик-так, 21:00 е/, "Днес вече: 35 мин с книга."],
    [/^Прозорец: Тъмно е, звездите четат$/, "не пита къде си"],
    [/^Метърът: Ниво \d+$/, "най-долу е ниво 1, най-горе е 100"],
    [/^Кутия с панделка: Шшт… подарък за ниво 2$/, "Зад него се кри"],
    [/^Бюро: Алиса$/, "Пази ти страницата."],
    [/^Грамофон: Моби Дик$/, "Продължава точно от думата, на която спря."],
    [/^Фар: 3 етажа$/, "Днес пораснах с една стъпчица!"],
    [/^Легло: Гардеробът под леглото$/, "намираме нова дрешка"],
  ] as const;
  for (const [name, words] of things) {
    await thing(page, name).click();
    await expect(panel).toContainText(words);
    await expect(panel.getByRole("heading", { level: 2 })).toBeFocused();
    await panel.getByRole("button", { name: "Назад в каютата" }).click();
    await expect(panel).toHaveCount(0);
    await expect(thing(page, name)).toBeFocused();
  }
});

test("a wall turns to the reader, and what hangs on it can still be tapped", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, READER);
  await openAt(page, "companion.room");
  const panel = room(page).locator(".room-panel h2");
  await expect(thing(page, /^Часовник/)).toBeVisible(); // a click of the mouse alone waits for nothing
  await page.mouse.click(WALL_BY_THE_WINDOW.x, WALL_BY_THE_WINDOW.y);
  await expect(panel).toHaveText("Стената с прозореца");
  // With less motion it is there at once.
  expect(await room(page).evaluate((one) => one.getAnimations({ subtree: true }).length)).toBe(0);
  await thing(page, /^Часовник/).click();
  await expect(panel).toHaveText(/^Тик-так/);
  // From the clock back to its wall, and from there into the room.
  await page.goBack();
  await expect(panel).toHaveText("Стената с прозореца");
  await page.goBack();
  await expect(panel).toHaveCount(0);
  // A tap beside everything goes back too, as it closes a sheet.
  await thing(page, /^Бюро/).click();
  await expect(panel).toBeVisible();
  await room(page).click({ position: { x: 20, y: 20 } });
  await expect(panel).toHaveCount(0);
  await thing(page, /^Календар/).press("Enter");
  await expect(panel).toHaveText("3 дни с книга");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(room(page)).toHaveCount(0);
});

test("a small light shows what can be tapped, and is gone while something is near", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openShelf(page, READER);
  await openAt(page, "companion.room");
  const lightOn = (name: RegExp): Promise<string> =>
    thing(page, name)
      .locator(".room-light")
      .evaluate((light) => getComputedStyle(light).opacity);
  await expect(thing(page, /^Бюро/)).toBeVisible();
  expect(await lightOn(/^Бюро/)).toBe("1");
  expect(await lightOn(/^Часовник/)).toBe("1");
  await thing(page, /^Бюро/).click();
  await expect(room(page).locator(".room-panel")).toBeVisible();
  expect(await lightOn(/^Бюро/)).toBe("0");
});

test("the book on the desk opens where it was left, and the bookcase leads to the shelf", async ({
  page,
}) => {
  await openShelf(page, READER);
  await openAt(page, "companion.home/companion.room");
  await thing(page, /^Библиотека/).click();
  await room(page).getByRole("button", { name: "Отвори рафта" }).click();
  await expect(room(page)).toHaveCount(0);
  await expect(hedgehog(page)).toHaveCount(0);
  await expect(shelf(page).getByRole("heading", { level: 1 })).toBeVisible();

  await openAt(page, "companion.room");
  await thing(page, /^Бюро/).click();
  await room(page).getByRole("button", { name: "Чети" }).click();
  await expect(page).toHaveURL(/full\.reader/);
});

test("with two pages the room stays on the left, and the bookcase brings the shelf at once", async ({
  page,
}) => {
  await openShelf(page, READER, { window: OPEN_FOLD, at: EVENING - 9 * HOUR });
  await openAt(page, "companion.room/main.settings");
  await expect(thing(page, /^Прозорец: Ден е, морето блести$/)).toBeVisible();
  await expect(page.locator('[data-screen="main.settings"]')).toBeVisible();
  await thing(page, /^Библиотека/).click();
  await expect(shelf(page).getByRole("heading", { level: 1 })).toBeVisible();
  await expect(thing(page, /^Библиотека/)).toBeVisible();
  await expect(room(page).locator(".room-panel")).toHaveCount(0);
});

test("the room of a new reader is whole and promises nothing that is not there", async ({
  page,
}) => {
  await openShelf(page);
  await openAt(page, "companion.room");
  await expect(thing(page, /^Библиотека: Тук е толкова празно, че кънти$/)).toBeVisible();
  await expect(thing(page, /^Бюро: Бюрото скучае$/)).toBeVisible();
  await thing(page, /^Грамофон: Тишина… чува се само морето$/).click();
  await expect(room(page).getByRole("button", { name: "Отвори рафта" })).toBeVisible();
});
