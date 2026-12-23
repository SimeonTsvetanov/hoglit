// The look, as the browser works it out.
import type { Page } from "@playwright/test";
import { readLookValue } from "../support/look-values.ts";
import { expect, test } from "../support/test.ts";

const NOON = new Date("2026-12-23T12:00+02:00");
const NIGHT = new Date("2026-12-23T22:00+02:00");

const root = (page: Page) => page.locator("html");

test.describe("does not move for a reader who asks for less motion:", () => {
  test.use({ timezoneId: "Europe/Sofia" });
  for (const [look, now] of [
    ["glass", NOON],
    ["dusk", NIGHT],
  ] as const) {
    test(look, async ({ page }) => {
      await page.clock.setFixedTime(now);
      await page.goto("/#main.shelf");
      const button = page.getByRole("button", { name: "Settings" });
      const timeOf = () =>
        button.evaluate((element) => getComputedStyle(element).transitionDuration);
      expect(await timeOf()).toBe("0.26s");
      await expect(root(page)).toHaveAttribute("data-look", look);
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect(await timeOf()).toBe("0s");
    });
  }
});

test.describe("follows the day in Sofia:", () => {
  test.use({ timezoneId: "Europe/Sofia", serviceWorkers: "block" }); // or the worker answers for the script held up below

  const barOf = (page: Page) => page.locator('meta[name="theme-color"]');

  /** Keeps the look of every frame that the page has drawn since it began to load. */
  async function watchFrames(page: Page): Promise<() => Promise<readonly string[]>> {
    await page.addInitScript(() => {
      const looks = new Set<string>();
      Object.assign(window, { looks });
      const look = (): void => {
        // Before the first paint there is no body, and nothing to be seen.
        if (document.body as HTMLElement | null) {
          looks.add(getComputedStyle(document.body).getPropertyValue("--look-bar").trim());
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    return () => page.evaluate(() => [...(window as unknown as { looks: Set<string> }).looks]);
  }

  for (const [hour, now, look, scheme] of [
    ["at night", NIGHT, "dusk", "dark"],
    ["at noon", NOON, "glass", "light"],
  ] as const) {
    const bar = readLookValue(look, "--look-bar");
    test(`${hour} no frame shows the other look, also after a reload`, async ({ page }) => {
      await page.clock.setFixedTime(now);
      const looksSeen = await watchFrames(page);
      // The app itself comes late, as on a slow connection: until then only the first look can have chosen.
      await page.route(/assets\/index-.*\.js/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await route.continue();
      });
      for (const open of [() => page.goto("/"), () => page.reload()]) {
        await open();
        await expect(page.locator("h1").last()).toBeVisible();
        expect(await looksSeen()).toEqual([bar]);
        await expect(root(page)).toHaveAttribute("data-look", look);
        await expect(root(page)).toHaveCSS("color-scheme", scheme);
        await expect(barOf(page)).toHaveAttribute("content", bar);
      }
    });
  }

  test("the evening comes while the app is open", async ({ page }) => {
    await page.clock.install({ time: NOON });
    await page.goto("/");
    await expect(page.locator("h1").last()).toBeVisible();
    await expect(root(page)).toHaveAttribute("data-look", "glass");
    await page.clock.setSystemTime(NIGHT);
    await page.clock.runFor(60_000);
    await expect(root(page)).toHaveAttribute("data-look", "dusk");
    await expect(barOf(page)).toHaveAttribute("content", readLookValue("dusk", "--look-bar"));
  });
});

test.describe("in Bulgarian", () => {
  test.use({ locale: "bg-BG" });
  test("both alphabets come in the font of the look", async ({ page }) => {
    await page.goto("/#main.shelf");
    await expect(page.locator("h1").last()).toHaveText("Рафт");
    const areHere = await page.evaluate(async () => {
      await document.fonts.ready;
      return ["Aa", "Рафт"].map((text) => document.fonts.check('16px "Sofia Sans Variable"', text));
    });
    expect(areHere).toEqual([true, true]);
  });
});
