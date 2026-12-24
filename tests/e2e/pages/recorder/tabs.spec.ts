// The recorder in real tabs: one that is gone without a word, and two at once, also while the history is deleted.
// Everything that needs only a clock is tested beside the code, in app/src/shell/recorder.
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

test("a history that is deleted in one tab does not come back from the one that reads", async ({
  context,
}) => {
  const reading = await openTab(context);
  const id = await openBook(reading);
  const other = await openTab(context);
  await other.evaluate(() => window.recorderPage.deleteHistory());
  expect(await look(other)).toMatchObject({ open: [], closed: [] });
  await reading.evaluate(() => window.recorderPage.close());
  const left = await look(reading);
  expect(left.heard).toEqual([]);
  expect([...left.open, ...left.closed].map((session) => session.id)).not.toContain(id);
});

// Every hour earns 45 units, so nothing is lost and nothing counted twice exactly when each session either lies there or
// is in the sum. The tab is closed at several moments, because nobody can hit the middle of a transaction on purpose.
test("a tab that is killed while it deletes leaves all of it or nothing", async ({ context }) => {
  test.setTimeout(120_000);
  const [PAST, TENTHS] = [2_000, 450];
  const witness = await openTab(context);
  await openBook(witness);
  await witness.evaluate((count) => window.recorderPage.addPast(count), PAST);
  const seen = new Set<string>();
  for (const wait of [0, 5, 20, 60, 150, 400, 5_000]) {
    const killed = await openTab(context);
    void killed.evaluate(() => window.recorderPage.deleteHistory()).catch(() => undefined);
    await witness.waitForTimeout(wait);
    await killed.close();
    const { closed, earlier } = await look(witness);
    seen.add(closed.length === 0 ? "all" : "nothing");
    if (closed.length === 0) {
      expect(earlier).toMatchObject({ tenths: PAST * TENTHS, days: PAST });
    } else {
      expect(closed).toHaveLength(PAST);
      expect(earlier).toBeUndefined();
    }
  }
  expect(seen).toContain("all");
});
