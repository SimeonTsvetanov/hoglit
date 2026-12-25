// Books from the file window of the browser to its own storage. The order of the steps and every failure are unit tests
// beside the code; here stands what only a browser can show.
import { createHash } from "node:crypto";
import type { Page } from "@playwright/test";
import { openWithProfile, test } from "../../support/profile.ts";
import { coverOf } from "../../support/cover-of.ts";
import { expect } from "../../support/test.ts";

/** Writes a tale, the made-up format of the test page. */
const tale = (title: string): string =>
  `TALE\n${JSON.stringify({ title, cover: { picture: coverOf(title), mediaType: "image/png" } })}`;

const sha256Of = (text: string): string => createHash("sha256").update(text).digest("hex");

/** Picks files with these names and texts, and waits until each has its answer. */
async function add(page: Page, texts: Readonly<Record<string, string>>): Promise<void> {
  const before = await page.evaluate(() => window.importPage.listAnswers().length);
  const opened = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add" }).click();
  await (
    await opened
  ).setFiles(
    Object.entries(texts).map(([name, text]) => ({
      name,
      mimeType: "",
      buffer: Buffer.from(text),
    })),
  );
  await expect
    .poll(() => page.evaluate(() => window.importPage.listAnswers().length))
    .toBe(before + Object.keys(texts).length);
}

test("picked books stand on the shelf after a reload, byte for byte, and what is no book does not", async ({
  page,
}) => {
  const [sea, land] = [tale("The sea"), tale("Земята")];
  await page.goto("/import/");
  await add(page, { "sea.tale": sea, "letter.txt": "Dear reader", "land.tale": land });
  expect(await page.evaluate(() => window.importPage.listAnswers())).toMatchObject([
    { name: "sea.tale", outcome: "added", bookId: sha256Of(sea) },
    { name: "letter.txt", outcome: "refused", error: { code: "FORMAT_UNKNOWN" } },
    { name: "land.tale", outcome: "added", bookId: sha256Of(land) },
  ]);
  await page.reload();
  const shelf = await page.evaluate(() => window.importPage.listShelf());
  expect(shelf).toHaveLength(2);
  expect(shelf).toEqual(
    expect.arrayContaining([
      { id: sha256Of(sea), title: "The sea", original: sea, cover: coverOf("The sea") },
      { id: sha256Of(land), title: "Земята", original: land, cover: coverOf("Земята") },
    ]),
  );
});

/** Opens the page in a window of its own, as an installed app has one. Only Chromium has such a switch. */
async function openAsApp(fixtures: Parameters<typeof openWithProfile>[0], profile: string) {
  const { launchOptions, baseURL = "" } = fixtures;
  const args = [...(launchOptions.args ?? []), `--app=${baseURL}/import/`];
  const browser = await openWithProfile(
    { ...fixtures, launchOptions: { ...launchOptions, args } },
    profile,
  );
  const [app] = browser.pages();
  if (app === undefined) throw new Error("The browser opened no window. See its switch --app.");
  return { browser, app };
}

test("the installed app asks once more for the promise that the tab did not get", async ({
  playwright,
  browserName,
  launchOptions,
  baseURL,
}, testInfo) => {
  const { browser, app } = await openAsApp(
    { playwright, browserName, launchOptions, baseURL },
    testInfo.outputPath("profile"),
  );
  // Played, because no browser says no on demand. The two windows share one storage.
  await browser.addInitScript(() => {
    navigator.storage.persisted = () => Promise.resolve(false);
    navigator.storage.persist = () => {
      localStorage.setItem("asked", `${localStorage.getItem("asked") ?? ""}+`);
      return Promise.resolve(false);
    };
  });
  const asked = () => app.evaluate(() => localStorage.getItem("asked"));
  await app.reload();
  const tab = await browser.newPage();
  await tab.goto("/import/");
  await add(tab, { "one.tale": tale("One"), "two.tale": tale("Two") });
  await expect.poll(asked).toBe("+");
  await add(app, { "three.tale": tale("Three") });
  await expect.poll(asked).toBe("++");
  await browser.close();
});
