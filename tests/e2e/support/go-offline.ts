// The way of a page without a service worker to lose its connection.
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { RUN } from "./run-settings.ts";

/**
 * Takes the connection away. In the app the service worker still has the drawings then (tests/e2e/shipped). A prepared page has
 * none, so here its drawings go on coming, and everything else fails. They come from the folder and not from the server: a request
 * that is still under way when the test ends would make it fail.
 */
export async function goOffline(page: Page): Promise<void> {
  await page.route(/\/assets\/[^/]+\.svg$/, (route) =>
    route.fulfill({ path: join(RUN.testPages.folder, new URL(route.request().url()).pathname) }),
  );
  await page.context().setOffline(true);
}
