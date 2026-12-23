// The look, as the browser works it out.
import { expect, test } from "../support/test.ts";

test("no look moves for a reader who asks for less motion", async ({ page }) => {
  await page.goto("/#main.shelf");
  const button = page.getByRole("button", { name: "Settings" });
  const timeOf = () => button.evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(await timeOf()).toBe("0.26s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await timeOf()).toBe("0s");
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
