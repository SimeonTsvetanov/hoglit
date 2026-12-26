// The way of a page without a service worker to lose its connection.
import type { Page } from "@playwright/test";

/**
 * Takes the connection away. In the app the service worker still has the drawings then (tests/e2e/shipped). A prepared page has
 * none, so here its drawings go on coming, and everything else fails.
 */
export async function goOffline(page: Page): Promise<void> {
  await page.route(/\/assets\/[^/]+\.svg$/, async (route) => {
    await route.fulfill({ response: await route.fetch() });
  });
  await page.context().setOffline(true);
}
