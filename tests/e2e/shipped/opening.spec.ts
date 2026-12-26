// How the built app opens: what the first screen weighs, and what the reader sees when it does not open.
import { gzipSync } from "node:zlib";
import { APP_LANGUAGES, errorWordKeys } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import en from "../../../app/src/shell/layers/words/en.json" with { type: "json" };
import bg from "../../../app/src/shell/layers/words/bg.json" with { type: "json" };
import { endWaiting } from "../support/pass-time.ts";
import { expect, test } from "../support/test.ts";

/** docs/PLAN.md §9.4, in bytes: the script of the first screen, and all that has to come before it can be read. */
const SCRIPT_LIMIT = 145_000;
const CRITICAL_LIMIT = 180_000;

/** Adds up what a page asks for, by type, as it travels from a server that compresses text. */
function weighRequests(page: Page): () => Promise<ReadonlyMap<string, number>> {
  const answers: Promise<readonly [string, number]>[] = [];
  page.on("response", (response) => {
    const type = response.request().resourceType();
    answers.push(
      response.body().then((body) => [type, Math.min(body.length, gzipSync(body).length)] as const),
    );
  });
  return async () => {
    const weights = new Map<string, number>();
    for (const [type, bytes] of await Promise.all(answers)) {
      weights.set(type, (weights.get(type) ?? 0) + bytes);
    }
    return weights;
  };
}

test.describe("the first screen", () => {
  test.use({ serviceWorkers: "block" }); // what the worker keeps for later comes after the first screen

  test("of a new reader stays light", async ({ page }) => {
    const weigh = weighRequests(page);
    await page.goto("/");
    await expect(page.locator("h1").last()).toBeVisible();
    await page.waitForLoadState("networkidle");
    const weights = await weigh();
    const [script = 0, style = 0, text = 0] = ["script", "stylesheet", "document"].map((type) =>
      weights.get(type),
    );
    expect(script).toBeGreaterThan(50_000); // or nothing was weighed
    expect(script).toBeLessThanOrEqual(SCRIPT_LIMIT);
    expect(script + style + text).toBeLessThanOrEqual(CRITICAL_LIMIT);
    // The fonts are left out: until they come, the text shows in another one.
  });
});

test("the app begins with the rolled-up hedgehog, before any of its code has come", async ({
  page,
}) => {
  const code = Promise.withResolvers<undefined>();
  await page.route(/assets\/index-.*\.js/, async (route) => {
    await code.promise;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const ball = page.locator("#start .start-ball");
  await expect(ball).toBeVisible();
  await expect
    .poll(() => ball.evaluate((picture: HTMLImageElement) => picture.naturalWidth))
    .toBeGreaterThan(0);
  code.resolve(undefined);
  await expect(page.locator("h1").last()).toBeVisible();
  await expect(page.locator(".start-scene")).toHaveCount(0);
});

test.describe("the app does not open", () => {
  test.use({ serviceWorkers: "block" }); // or the worker has the file that is missing here

  for (const [what, blocked] of [
    ["the words of the shell are missing", /assets\/en-.*\.js/],
    ["its script is missing", /assets\/index-.*\.js/],
  ] as const) {
    test(`because ${what}: a note says so after a while, and its link loads the page again`, async ({
      page,
    }) => {
      page.removeAllListeners("console"); // the browser writes there that a file is missing
      page.removeAllListeners("pageerror");
      let visits = 0;
      page.on("request", (request) => {
        if (request.isNavigationRequest()) visits += 1;
      });
      await page.route(blocked, (route) => route.abort());
      await page.goto("/");
      const note = page.locator(".start-note");
      await expect(note).toBeHidden(); // it would only flash before an app that opens in time
      await endWaiting(page);
      const { sentence, nextStep } = errorWordKeys("APP_NOT_STARTED");
      const texts: Readonly<Record<string, Readonly<Record<string, string>>>> = { en, bg };
      for (const language of APP_LANGUAGES) {
        const words = texts[language];
        await expect(note.locator(`[lang=${language}]`)).toHaveText(
          `${String(words?.[sentence])} ${String(words?.[nextStep])}`,
        );
      }
      expect(visits).toBe(1); // without a worker it would only fail again, so app/src/load-again.ts does nothing
      await page.unroute(blocked);
      await page.getByRole("link").first().click();
      await expect(page.locator("h1").last()).toBeVisible();
      await expect(note).toHaveCount(0);
    });
  }
});
