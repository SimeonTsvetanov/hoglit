// The recorder in real tabs: one that is gone without a word, and two at once. Everything that needs only a clock is tested
// beside the code, in app/src/shell/recorder.
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

test.use({ timezoneId: "Europe/Sofia" });

const look = (tab: Page) => tab.evaluate(() => window.recorderPage.look());

async function openTab(context: BrowserContext): Promise<Page> {
  const tab = await context.newPage();
  await tab.goto("/recorder/");
  return tab;
}

/** Opens a book in a tab, and waits until its session is stored. */
async function openBook(tab: Page): Promise<string> {
  await tab.evaluate(() => {
    window.recorderPage.open();
  });
  await expect.poll(async () => (await look(tab)).open.length).toBe(1);
  return (await look(tab)).open[0]?.id ?? "none";
}

test("the next start closes the session of a tab that is gone, and sends its end once", async ({
  context,
}) => {
  const killed = await openTab(context);
  const id = await openBook(killed);
  await killed.close();
  const next = await openTab(context);
  await expect.poll(() => look(next)).toMatchObject({ open: [], closed: [{ id }], heard: [id] });
  const [session] = (await look(next)).closed;
  expect(session).toMatchObject({ timeZone: "Europe/Sofia", appVersion: "test" });
  await next.reload();
  expect(await look(next)).toMatchObject({ open: [], closed: [{ id }], heard: [] });
});

test("a tab that starts leaves the session alone that another tab still reads in", async ({
  context,
}) => {
  const reading = await openTab(context);
  const id = await openBook(reading);
  const other = await openTab(context);
  expect(await look(other)).toMatchObject({ open: [{ id }], closed: [], heard: [] });
  await reading.evaluate(() => window.recorderPage.close());
  await expect.poll(() => look(reading)).toMatchObject({ open: [], closed: [{ id }], heard: [id] });
  expect((await look(other)).heard).toEqual([]);
});
