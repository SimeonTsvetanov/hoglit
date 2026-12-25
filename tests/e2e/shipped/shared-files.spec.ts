// A book that another app shares with ours, or that is opened with ours, in the app as it ships. The browser cannot be asked
// to share in a test: a form of a foreign page posts to the address in the manifest, which is what the browser does.
import { INTERNAL_ID } from "@app/core/contracts";
import type { BrowserContext, Page } from "@playwright/test";
import { answersOn, type FileToPick, letter, recording, sample } from "../support/given-files.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

/** Installs the app and closes it. */
async function visitAndClose(context: BrowserContext): Promise<void> {
  const page = await context.newPage();
  await page.goto("/");
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  await page.close();
}

/** Shares files as another app does, while no window of ours is open. */
async function share(
  context: BrowserContext,
  address: string,
  files: readonly FileToPick[],
): Promise<Page> {
  const page = await context.newPage();
  await page.setContent(
    `<form method="post" enctype="multipart/form-data" action="${address}">` +
      `<input type="file" name="files" multiple><button>Share</button></form>`,
  );
  await page.locator("input").setInputFiles([...files]);
  await page.getByRole("button", { name: "Share" }).click();
  return page;
}

/** Says yes to the question about what has come. */
async function allow(page: Page): Promise<void> {
  await page.getByRole("alertdialog").getByRole("button", { name: "Add" }).click();
}

/** What still waits to be put on the shelf. */
const waiting = (page: Page) =>
  page.evaluate((store) => caches.has(store), `${INTERNAL_ID}-shared`);

test("shared files come onto the shelf with their answers, also with the app closed and no connection", async ({
  context,
  baseURL,
}) => {
  const address = new URL("/share", baseURL).href;
  await visitAndClose(context);
  const chapters = ["Out", "Home"].map((title, at) =>
    recording(`${title} – Дом.mp3`, { seconds: 5, album: "The Sea", title, track: at + 1 }),
  );
  const first = await share(context, address, chapters);
  await expect(first).toHaveURL(/\/(#.*)?$/);
  await expect(first.getByRole("alertdialog")).toContainText("Out – Дом.mp3, Home – Дом.mp3");
  await allow(first);
  await expect(shelfOf(first).getByRole("button", { name: "The Sea", exact: true })).toBeVisible();
  await first.close();

  await context.setOffline(true);
  const page = await share(context, address, [sample("alice"), letter("писмо.txt")]);
  await allow(page);
  // Only what did not become a book needs an answer.
  await expect(answersOn(shelfOf(page))).toHaveCount(1);
  await expect(answersOn(shelfOf(page))).toContainText("писмо.txt");
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(2);
  await expect.poll(() => waiting(page)).toBe(false);
  await page.reload();
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(2);
  await expect(answersOn(shelfOf(page))).toHaveCount(0);
});

test("nothing comes onto the shelf without a yes, because any page on the web can send a file", async ({
  context,
  baseURL,
}) => {
  await visitAndClose(context);
  const page = await share(context, new URL("/share", baseURL).href, [sample("alice")]);
  await expect(page.getByRole("alertdialog")).toContainText("alice");
  await page.reload(); // the question is asked again: nothing was answered
  await expect(page.getByRole("alertdialog")).toContainText("alice");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect.poll(() => waiting(page)).toBe(false);
  await page.reload();
  await expect(shelfOf(page)).toBeVisible();
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});

test("a share without a file is answered on the shelf", async ({ context, baseURL }) => {
  await visitAndClose(context);
  const page = await context.newPage();
  await page.setContent(
    `<form method="post" enctype="multipart/form-data" action="${new URL("/share", baseURL).href}"><button>Share</button></form>`,
  );
  await page.getByRole("button").click();
  await expect(answersOn(shelfOf(page))).toHaveCount(1);
  await expect(page).toHaveURL(/\/(#.*)?$/);
});

test("a book that is opened with the app comes onto the shelf", async ({ page }) => {
  // The queue of a tab stays empty: this one gives the page what an installed app gets.
  const { name, buffer } = sample("alice");
  await page.addInitScript(
    ([fileName, bytes]) => {
      const file = new File([Uint8Array.from(bytes)], fileName);
      const handle = { name: fileName, getFile: () => Promise.resolve(file) };
      Object.defineProperty(window, "launchQueue", {
        value: {
          setConsumer: (take: (launch: object) => void) => {
            take({ files: [handle] });
          },
        },
      });
    },
    [name, [...buffer]] as const,
  );
  await page.goto("/#main.shelf");
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
});
