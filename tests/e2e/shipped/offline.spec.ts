// The app without a connection, and a new version beside an old one.
import { rm } from "node:fs/promises";
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../support/test.ts";
import { buildTomorrow, startServer, TODAY } from "./versions.ts";

/** Waits until the service worker has kept the whole app and answers for this page. */
async function waitUntilKept(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** Says how far a service worker is, inside the worker: "installed" while it waits, "activated" once it serves the app. */
function stateOfWorker(): string {
  return (self as unknown as { serviceWorker: ServiceWorker }).serviceWorker.state; // because the types are those of a page
}

/** The title of the shelf. For a new reader the first run lies over it. */
const titleOf = (page: Page) => page.locator('[data-screen="main.shelf"] h1');

test.describe("after one visit the app opens without a connection", () => {
  for (const { locale, shelf, other, settings } of [
    { locale: "en-US", shelf: "Shelf", other: "Български", settings: "Настройки" },
    { locale: "bg-BG", shelf: "Рафт", other: "English", settings: "Settings" },
  ]) {
    test.describe(locale, () => {
      test.use({ locale });
      test("also a part never opened, and the other language", async ({ page, context }) => {
        await page.goto("/#main.shelf");
        await waitUntilKept(page);
        await context.setOffline(true);
        await page.reload();
        await expect(titleOf(page)).toHaveText(shelf);
        await page.goto("/#main.settings");
        await page.getByRole("button", { name: other }).click();
        await expect(page.getByRole("heading", { name: settings })).toBeVisible();
      });
    });
  }

  test("also at an address that does not exist", async ({ page, context }) => {
    await page.goto("/#main.shelf");
    await waitUntilKept(page);
    await context.setOffline(true);
    await page.goto("/wrong#main.shelf");
    await expect(titleOf(page)).toHaveText("Shelf");
  });
});

test.describe("a new version", () => {
  let tomorrow = "";
  test.beforeAll(async () => {
    tomorrow = await buildTomorrow();
  });
  test.afterAll(async () => {
    await rm(tomorrow, { recursive: true });
  });

  /** Opens the shelf in a new window and says which one it shows. */
  async function openShelf(context: BrowserContext, address: string): Promise<Page> {
    const page = await context.newPage();
    await page.goto(`${address}/#main.shelf`);
    await expect(titleOf(page)).toBeVisible();
    return page;
  }

  test("waits until the last window of the old one is closed, and no window mixes the two", async ({
    context,
  }) => {
    const server = await startServer(TODAY);
    const first = await openShelf(context, server.address);
    await waitUntilKept(first);

    server.serve = () => tomorrow;
    const nextWorker = context.waitForEvent("serviceworker");
    const second = await openShelf(context, server.address);
    // The browser takes its time before it looks for a new version. So the limit counts from the moment it has found one.
    const worker = await nextWorker;
    await expect.poll(() => worker.evaluate(stateOfWorker)).toBe("installed");
    // The settings come only now, and the server no longer has the old ones.
    for (const page of [first, second]) {
      await page.getByRole("button", { name: "Settings" }).click();
      await expect(page.getByRole("heading", { name: "Settings" })).toHaveText("Settings");
    }
    await Promise.all([first.close(), second.close()]);

    // The browser lets the new worker begin a moment after the last window has gone. The worker is asked and not a window:
    // one that opens while Chromium ends the old worker can stay empty for ever, because its page is cut off half-way.
    await expect.poll(() => worker.evaluate(stateOfWorker)).toBe("activated");
    const third = await openShelf(context, server.address);
    await expect(titleOf(third)).toHaveText("Shelf 2");
    await third.getByRole("button", { name: "Settings 2" }).click();
    await expect(third.getByRole("heading", { name: "Settings 2" })).toBeVisible();
    // Nothing of the old version stays on the device.
    expect(await third.evaluate(() => caches.keys())).toHaveLength(1);
    server.close();
  });

  test("that arrives while the old one is being kept leaves nothing half kept", async ({
    page,
  }) => {
    const server = await startServer(TODAY);
    // A server that still has the old files, but already gives the new page.
    let hasNewPage = false;
    server.serve = (path) => {
      if (path === "/service-worker.js") hasNewPage = true;
      return path === "/" && hasNewPage ? tomorrow : TODAY;
    };
    await page.addInitScript(() => {
      const register = navigator.serviceWorker.register.bind(navigator.serviceWorker);
      navigator.serviceWorker.register = async (...asked) => {
        const registration = await register(...asked);
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          document.documentElement.dataset["worker"] = worker.state;
        });
        return registration;
      };
    });
    await page.goto(`${server.address}/#main.shelf`);
    await expect(page.locator("html")).toHaveAttribute("data-worker", "redundant");

    // The next visit finds one whole version and keeps it.
    server.serve = () => tomorrow;
    await page.reload();
    await waitUntilKept(page);
    server.close();
    await page.reload();
    await expect(titleOf(page)).toHaveText("Shelf 2");
  });
});
