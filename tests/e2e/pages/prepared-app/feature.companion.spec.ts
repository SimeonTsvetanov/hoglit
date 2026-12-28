// The hedgehog as a reader meets it: from the shelf to its screen, its name, and the numbers. Which numbers, and how they are
// counted, is tested beside the code. The name of this file is the id of the module, so it goes with the module.
import { COMPANION_NAME, EARLIER_GROWTH } from "@app/core/companion";
import { INTERNAL_ID } from "@app/core/contracts";
import { FACT } from "@app/core/sessions";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { hedgehog, openHome } from "./feature.companion.reader.ts";
import { openShelf, readFor, shelfOf as shelf } from "./kept-reading.ts";

test.use({ locale: "bg-BG", timezoneId: "Europe/Sofia" });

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
  await shelf(page).getByRole("button", { name: "Твоят таралеж Ниво 1" }).click();
  const screen = hedgehog(page);
  await expect(screen.getByRole("heading", { level: 1 })).toHaveText("Твоят таралеж");
  await expect(screen.getByRole("button", { name: "Хайде вътре" }).last()).toBeVisible();
  await expect(screen).toContainText("Още 2 мин четене до ниво 2.");
  await expect(screen).toContainText("Почети минута-две и тук ще се появят първите числа.");
  await expect(screen.locator("dl")).toHaveCount(0);

  const field = screen.getByRole("textbox", { name: "Как да му викаме?" });
  await expect(field).toHaveValue("Бодли");
  await field.fill("   ");
  await field.press("Enter");
  await expect(screen.getByRole("alert")).toHaveText("Поне една буквичка, моля.");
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
  await expect(shelf(page).getByRole("button", { name: "Гошо Ниво 1" })).toBeVisible();
});

test("who has read sees the level and the numbers, and the others on demand", async ({ page }) => {
  await openShelf(page, [
    readFor(35, 0),
    readFor(70, 1),
    ...[9, 10, 11].map((daysAgo) => readFor(20, daysAgo)),
    [`${INTERNAL_ID}:${COMPANION_NAME.name}:app`, { id: "app", version: 13, name: "Бодли" }],
  ]);
  await openHome(page, "Бодли");
  const screen = hedgehog(page);
  await expect(screen).toContainText("Ниво 7");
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

test("who stayed away finds the hedgehog rolled up on top of the menu, and a tap leads to it", async ({
  page,
}) => {
  await openShelf(page, [readFor(20, 30)]);
  await shelf(page).getByRole("button", { name: "Меню" }).click();
  const menu = page.locator('[data-screen="sheet.menu"]');
  const inMenu = menu.getByRole("button", { name: "Аз съм кълбо!" });
  await expect(inMenu).toContainText("0 от 30 мин");
  await expect(inMenu.locator("image")).toHaveAttribute("href", /hedgehog-curled/);
  // It looks out over the edge of the panel.
  const top = async (one: Locator): Promise<number> => (await one.boundingBox())?.y ?? Number.NaN;
  await expect
    .poll(
      async () => (await top(menu.locator(".sheet-panel"))) - (await top(inMenu.locator("image"))),
    )
    .toBeGreaterThan(20);
  await inMenu.click();
  await expect(menu).toHaveCount(0);
  await expect(hedgehog(page)).toContainText("Аз съм кълбо!");
  await expect(hedgehog(page)).toContainText("Ниво");
  // The bar ends where the line below it ends, and does not run out of the page.
  const right = async (one: Locator): Promise<number> => {
    const box = await one.boundingBox();
    return box === null ? Number.NaN : box.x + box.width;
  };
  const line = hedgehog(page).locator(".companion-day-line");
  expect(await right(line.locator(".companion-day-bar"))).toBeCloseTo(
    await right(line.locator("p").first()),
    0,
  );
});

test("the bar fills up to a goal of the reader's own, and with it the hedgehog beams", async ({
  page,
}) => {
  await openShelf(page, [readFor(20, 0)]);
  const onShelf = shelf(page).getByRole("button", { name: "Твоят таралеж Ниво" });
  await expect(onShelf).toContainText("20 от 30 мин днес");
  await expect(onShelf).toHaveAccessibleDescription("Наострил съм ушички!");
  await page.goto("/prepared-app/#main.settings");
  const settings = page.locator('[data-screen="main.settings"]');
  const line = settings.getByRole("slider", { name: "Цел за четене" });
  await expect(line).toHaveAttribute("aria-valuetext", "30 мин на ден");
  await line.press("ArrowLeft");
  await line.press("ArrowLeft");
  await expect(settings).toContainText("20 мин на ден");
  await page.reload();
  await expect(line).toHaveAttribute("aria-valuetext", "20 мин на ден");
  await page.goto("/prepared-app/#main.shelf");
  await expect(onShelf).toContainText("20 от 20 мин днес");
  await expect(onShelf).toHaveAccessibleDescription(
    "Днешната цел е наша! Сияя до последната бодличка.",
  );
  await expect(onShelf.locator("image").last()).toHaveAttribute("href", /hedgehog-young-proud/);
});

test("a tap on the level opens the growth trail where the hedgehog is, and the months are one tap away", async ({
  page,
}) => {
  await openShelf(page, [readFor(35, 0), readFor(70, 1), readFor(30, 9)]);
  await shelf(page).getByRole("button", { name: /Ниво/ }).click();
  await hedgehog(page).getByRole("button", { name: /^Ниво/ }).click();
  const trail = page.locator('[data-screen="main.growth"]');
  await expect(trail.getByRole("heading", { level: 1 })).toHaveText("Таралежче бебе");
  await expect(trail.getByRole("listitem")).toHaveCount(100);
  const here = trail.locator('[aria-current="step"]');
  await expect(here).toContainText("Тук си");
  await expect(here).toBeInViewport({ ratio: 1 });
  await expect(
    trail.getByRole("listitem").filter({ hasText: "14 декември" }).first(),
  ).toBeAttached();
  await page.goBack();
  await hedgehog(page).getByRole("button", { name: "Месеци и години" }).click();
  await expect(page.locator('[data-screen="main.stats"]')).toBeVisible();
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
    .getByRole("button", { name: /Ниво 100 / })
    .click();
  const screen = hedgehog(page);
  await expect(screen).toContainText("Стар мъдрец");
  await expect(screen).toContainText("Звезди: 1");
  await expect(screen.locator("image").last()).toHaveAttribute("href", /hedgehog-old/);
  const running = await screen.evaluate(
    (element) => element.getAnimations({ subtree: true }).length,
  );
  expect(running).toBe(0);
});

test("a device that refuses to write says so, and keeps what was typed", async ({ page }) => {
  await page.goto("/prepared-app/?storage=unwritable#companion.home");
  const field = hedgehog(page).getByRole("textbox");
  await field.fill("Гошо");
  await field.press("Enter");
  await expect(hedgehog(page).getByRole("alert")).toBeVisible();
  await expect(field).toHaveValue("Гошо");
});

test("without the module the shelf has no such button", async ({ page }) => {
  await page.goto("/prepared-app/?without=feature.companion#main.shelf");
  await expect(shelf(page).getByRole("button", { name: "Меню" })).toBeVisible();
  await expect(shelf(page).getByRole("button", { name: /Ниво/ })).toHaveCount(0);
});
