// Two versions of the app: how a new one comes to a device that has an old one, and that no window ever mixes them.
import { rm } from "node:fs/promises";
import type { BrowserContext, Page, Worker } from "@playwright/test";
import { passFirstRunByHand } from "../support/open-book.ts";
import { openFromMenu } from "../support/open-from-menu.ts";
import { expect, test } from "../support/test.ts";
import {
  buildVersion,
  NOWHERE,
  startServer,
  titleOf,
  TODAY,
  waitUntilKept,
  WORDS_OF_TOMORROW,
} from "./versions.ts";

let tomorrow = "";
test.beforeAll(async () => {
  tomorrow = await buildVersion([WORDS_OF_TOMORROW]);
});
test.afterAll(async () => {
  await rm(tomorrow, { recursive: true });
});

/** Says how far a service worker is, inside the worker: "installed" while it waits, "activated" once it serves the app. */
function stateOfWorker(): string {
  return (self as unknown as { serviceWorker: ServiceWorker }).serviceWorker.state; // because the types are those of a page
}

/** The line about the new version. */
const lineOf = (page: Page) => page.getByRole("status").filter({ hasText: "A new version" });

/** Marks the page, so that `expectSame` can tell whether it was loaded again since. */
const markSame = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.documentElement.dataset["same"] = "yes";
  });
const expectSame = (page: Page) => expect(page.locator("html")).toHaveAttribute("data-same", "yes");

/** The versions of the app on the device. A part that loads later lies beside them, and is replaced when it changes itself. */
const versionsKept = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await caches.keys()).filter((store) => !store.includes(":part:")));

/** Opens a screen in a new window. */
async function openWindow(context: BrowserContext, address: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(address);
  await expect(page.locator("[data-screen] h1").last()).toBeVisible();
  return page;
}

/**
 * Opens the shelf and the settings of today in two windows, as a reader who has been here before, and then makes a
 * release. Returns when the new version waits on the device and both windows say so.
 */
async function openTwoAndRelease(context: BrowserContext) {
  const server = await startServer(TODAY);
  const shelf = await openWindow(context, server.address);
  await passFirstRunByHand(shelf);
  await waitUntilKept(shelf);
  server.serve = () => tomorrow;
  const nextWorker = context.waitForEvent("serviceworker");
  // The start of this window asks for a new version: the browser does so by itself, and app-versions.ts too.
  const settings = await openWindow(context, `${server.address}/#main.settings`);
  const worker = await nextWorker;
  for (const page of [shelf, settings]) {
    await expect(lineOf(page)).toBeVisible();
    await markSame(page);
  }
  return { server, shelf, settings, worker };
}

const stateOf = (worker: Worker) => expect.poll(() => worker.evaluate(stateOfWorker));

test.describe("a new version", () => {
  test("waits without a tap until the last window is closed, and nothing is loaded again", async ({
    context,
  }) => {
    const { server, shelf, settings, worker } = await openTwoAndRelease(context);
    await stateOf(worker).toBe("installed");
    // The settings come into the first window only now, and the server no longer has the old ones.
    await openFromMenu(shelf, "Settings");
    for (const page of [shelf, settings]) {
      await expect(page.getByRole("heading", { name: "Settings" })).toHaveText("Settings");
      await expectSame(page);
    }
    await Promise.all([shelf.close(), settings.close()]);

    // The browser lets the new worker begin a moment after the last window has gone.
    await stateOf(worker).toBe("activated");
    const third = await openWindow(context, `${server.address}/#main.shelf`);
    await expect(titleOf(third)).toHaveText("Home 2");
    await expect(lineOf(third)).toHaveCount(0);
    await openFromMenu(third, "Settings 2");
    await expect(third.getByRole("heading", { name: "Settings 2" })).toBeVisible();
    // Nothing of the old version stays on the device.
    expect(await versionsKept(third)).toHaveLength(1);
    server.close();
  });

  test("one tap brings it to every window, on the screen that was open, with files of one version", async ({
    context,
  }) => {
    const { server, shelf, settings } = await openTwoAndRelease(context);
    const missing: string[] = [];
    context.on("response", (response) => {
      if (!response.ok()) missing.push(response.url());
    });
    await lineOf(shelf).getByRole("button", { name: "Update" }).click();

    await expect(titleOf(shelf)).toHaveText("Home 2");
    await expect(settings.getByRole("heading", { name: "Settings 2" })).toBeVisible();
    expect(new URL(shelf.url()).hash).toBe("");
    await expect(shelf.locator('[data-screen]:not([data-screen="companion.home"])')).toHaveCount(1);
    expect(new URL(settings.url()).hash).toBe("#main.settings");
    for (const page of [shelf, settings]) {
      await expect(lineOf(page)).toHaveCount(0);
      expect(await versionsKept(page)).toHaveLength(1);
    }
    expect(missing).toEqual([]);

    // Each window is whole, also without the server.
    server.close();
    await openFromMenu(shelf, "Settings 2");
    await expect(shelf.getByRole("heading", { name: "Settings 2" })).toBeVisible();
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
    await expect(titleOf(page)).toHaveText("Home 2");
  });
});

test.describe("a window that opens in the moment of the change", () => {
  /**
   * Plays that moment, which no test can hit: the page is still the old one, and nobody has its files any more.
   *
   * @param serveOld - Returns the folder that answers a path as long as the page is the old one.
   * @param oldPages - How often a window still gets the old page.
   * @returns How often a window has asked for the page.
   */
  async function openCutOff(
    page: Page,
    serveOld: (path: string) => string,
    oldPages = 1,
  ): Promise<() => number> {
    const server = await visitAndLoseStores(page);
    let visits = 0;
    server.serve = (path, isVisit) => {
      if (isVisit) visits += 1;
      if (visits > oldPages) return tomorrow;
      return isVisit ? TODAY : serveOld(path);
    };
    // With a question mark, or the browser's own cache would give the page and nobody would be asked.
    await page.goto(`${server.address}/?moment#main.shelf`);
    return () => visits;
  }

  /** Opens the app and takes away what the service worker has kept, but not the worker. */
  async function visitAndLoseStores(page: Page) {
    page.removeAllListeners("console"); // the browser writes there that a file is missing
    page.removeAllListeners("response");
    const server = await startServer(TODAY);
    await page.goto(`${server.address}/#main.shelf`);
    await waitUntilKept(page);
    await page.evaluate(async () => {
      for (const name of await caches.keys()) await caches.delete(name);
    });
    return server;
  }

  for (const [what, serveOld] of [
    ["its files are", () => tomorrow],
    ["only its style is", (path: string) => (path.endsWith(".css") ? NOWHERE : TODAY)],
  ] as const) {
    test(`loads itself again when ${what} gone, and is the new version`, async ({ page }) => {
      const visits = await openCutOff(page, serveOld);
      await expect(titleOf(page)).toHaveText("Home 2");
      expect(visits()).toBe(2);
    });
  }

  test("does so once, and then says that the app has not opened", async ({ page }) => {
    const visits = await openCutOff(page, () => tomorrow, Infinity);
    // Asked in the window: the server counts the second visit while the first page is still shown.
    await page.waitForFunction(() =>
      performance
        .getEntriesByType("navigation")
        .some((entry) => (entry as PerformanceNavigationTiming).type === "reload"),
    );
    await page.waitForLoadState();
    await page.evaluate(() => {
      for (const waiting of document.getAnimations()) waiting.finish();
    });
    await expect(page.locator(".start-note")).toBeVisible();
    expect(visits()).toBe(2);
  });

  test("is not loaded again once the app is drawn: a part whose style is missing says so", async ({
    page,
  }) => {
    const server = await visitAndLoseStores(page);
    server.serve = (path) => (path.endsWith(".css") ? NOWHERE : TODAY);
    await markSame(page);
    await page
      .locator('[data-screen="main.shelf"]')
      .getByRole("button", { name: "Menu" })
      .press("Enter");
    // The menu itself: on a slow computer a part of the home screen may still have been on its way too, and says the same.
    const menu = page.getByRole("region", { name: "Something is missing" });
    await expect(menu.getByRole("alert")).toContainText("This part of the app did not open.");
    await expectSame(page);
  });
});
