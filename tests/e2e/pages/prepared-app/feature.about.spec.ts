// About, the note after an update, and the way to the home screen. The name of this file is the id of the module, so it goes
// with the module.
import { INTERNAL_ID } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import type { Locator, Page } from "@playwright/test";
import { VERSIONS } from "../../../../app/src/features/about/versions.ts";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";

const [{ number: NEWEST }] = VERSIONS;
const PLACE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

const shelf = (page: Page): Locator => page.locator('[data-screen="main.shelf"]');
const about = (page: Page): Locator => page.locator('[data-screen="main.about"]');
const steps = (page: Page): Locator => page.locator('[data-screen="sheet.install"]');

/** Opens the shelf of somebody who has read so many minutes, and has seen the news of these versions. */
async function openShelfAfter(page: Page, minutes: number, seen: readonly string[]): Promise<void> {
  await setWindow(page, PHONE);
  const session = {
    id: "s1",
    version: SESSION.version,
    editionId: "alice",
    mode: "read",
    startedAt: 1_798_135_200_000,
    endedAt: 1_798_135_200_000 + minutes * 60_000,
    day: "2026-12-24",
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    activeSeconds: minutes * 60,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words: 0,
    wordSeconds: 0,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.1.0",
  };
  const hints = seen.map((number) => `feature.about.version-${number}`);
  const cells: readonly (readonly [string, object])[] = [
    [`${INTERNAL_ID}:firstRun:app`, { id: "app", version: 3, isDone: true }],
    ...(minutes > 0 ? [[`${INTERNAL_ID}:${SESSION.name}:s1`, session] as const] : []),
    ...hints.map(
      (id) => [`${INTERNAL_ID}:hint:${id}`, { id, version: 11, isShown: true }] as const,
    ),
  ];
  // Before the app runs and only once: an app that already runs could write down after us that the news was shown.
  await page.addInitScript((all) => {
    if (sessionStorage.length > 0) return;
    for (const [key, record] of all) sessionStorage.setItem(key, JSON.stringify(record));
  }, cells);
  await page.goto("/prepared-app/#main.shelf");
  await expect(shelf(page).getByRole("heading", { level: 1 })).toBeVisible();
}

/** Lets the browser offer to install the app, as Chromium does, and counts how often it is asked to. */
async function offerToInstall(page: Page): Promise<void> {
  await page.evaluate(() => {
    const offer = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: () => {
        document.documentElement.dataset["asked"] = "yes";
        return Promise.resolve();
      },
    });
    dispatchEvent(offer);
  });
}

test("About tells the version and what is new, and leads to the letter and the licences", async ({
  page,
}) => {
  await openShelfAfter(page, 0, []);
  await openFromMenu(page, "About Hoglit");
  await expect(about(page)).toContainText(`Version ${NEWEST}`);
  await expect(about(page).getByRole("article").first().getByRole("listitem")).not.toHaveCount(0);
  await expect(about(page).getByRole("link", { name: /^Privacy/ })).toHaveAttribute(
    "href",
    "/privacy/",
  );
  await about(page).getByRole("button", { name: "Licences" }).press("Enter");
  await expect(page.locator('[data-screen="main.licences"] h1')).toBeFocused();
  await page.goBack();
  await about(page)
    .getByRole("button", { name: /^Write to us/ })
    .press("Enter");
  await expect(page.locator('[data-screen="main.report"] h1')).toBeFocused();
});

test("after an update one quiet note leads to what is new, and does not come back", async ({
  page,
}) => {
  await openShelfAfter(page, 5, ["0.1"]);
  const note = shelf(page).getByRole("button", { name: /^Updated: see what is new/ });
  await note.click();
  await expect(about(page).getByRole("heading", { name: "What is new" })).toBeVisible();
  await page.goBack();
  await expect(note).toHaveCount(0);
  await page.reload();
  await openFromMenu(page, "About Hoglit"); // by then the shelf has looked for news
  await page.goBack();
  await expect(note).toHaveCount(0);
});

test("a new reader hears of no update, and is not asked to install anything", async ({ page }) => {
  await openShelfAfter(page, 0, []);
  await offerToInstall(page);
  await openFromMenu(page, "About Hoglit");
  await page.goBack();
  await expect(shelf(page).getByRole("button", { name: /Updated|home screen/ })).toHaveCount(0);
});

test("after ten minutes of reading the app offers itself once, and the browser asks", async ({
  page,
}) => {
  await openShelfAfter(page, 12, [NEWEST]);
  await offerToInstall(page);
  await shelf(page)
    .getByRole("button", { name: /^Put Hoglit on your home screen/ })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-asked", "yes");

  await page.evaluate(() => {
    dispatchEvent(new Event("appinstalled"));
  });
  await openFromMenu(page, "Settings");
  const settings = page.locator('[data-screen="main.settings"]');
  const section = settings.getByRole("region", { name: "On your home screen" });
  await expect(section).toContainText("Installed");
  await expect(section.getByRole("button")).toHaveCount(0);
});

test("a browser that offers nothing gets the two steps, from the menu", async ({ page }) => {
  await openShelfAfter(page, 0, []);
  await openFromMenu(page, "Install the app It opens from its own icon, also without a connection");
  await expect(steps(page).getByRole("listitem")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(steps(page)).toHaveCount(0);
});

test("in a wide window the hedgehog stands beside the shelf, and the menu in the middle", async ({
  page,
}) => {
  await openShelfAfter(page, 0, []);
  await setWindow(page, { width: 1280, height: 800, hinge: undefined, posture: "flat" });
  const left = page.locator('[data-screen="companion.home"]');
  await expect(left).toHaveAttribute("data-page", "left");
  await expect(left.getByRole("img")).toBeVisible();
  await expect(left.getByRole("button", { name: "Close" })).toHaveCount(0);
  await shelf(page).getByRole("button", { name: "Menu" }).press("Enter");
  const panel = page.locator('[data-screen="sheet.menu"] .sheet-panel');
  await panel.evaluate((element) =>
    Promise.all(element.getAnimations().map(({ finished }) => finished)),
  );
  const box = await panel.boundingBox();
  const middle = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  expect(Math.abs(middle - 640)).toBeLessThan(2);
  // What the left page shows already has no row.
  await expect(panel.getByRole("button", { name: "Your hedgehog" })).toHaveCount(0);
  expect(
    await page.evaluate(() => {
      const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement;
      return [scrollHeight - clientHeight, scrollWidth - clientWidth];
    }),
  ).toEqual([0, 0]);
});
