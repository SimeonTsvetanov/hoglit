// The file window of the browser itself: closing it, a browser that does not say so, a call without a tap, and what the
// window offers on a phone with Android.
import { devices, type FileChooser, type Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

/** What a test asks of the element behind a file window. */
const inputOf = (chooser: FileChooser) =>
  chooser.element().evaluate((element) => {
    const { accept, hidden, isConnected } = element as HTMLInputElement;
    return { accept, hidden, isConnected };
  });

/** Lets every tap on the button pick, and returns the answers in the order in which they come. */
async function pickOnTap(page: Page) {
  await page.goto("/files/");
  return page.evaluateHandle(() => {
    const answers: string[] = [];
    let taps = 0;
    document.querySelector("#add")?.addEventListener("click", () => {
      taps += 1;
      const tap = String(taps);
      void window.filesPage.files.pick({ several: true }).then((files) => {
        answers.push(`tap ${tap}: ${String(files.length)}`);
      });
    });
    return answers;
  });
}

test("closing the real file window is an answer, every time", async ({ page }) => {
  // Nobody listens for the file window here, so Playwright leaves it alone. Without a screen it closes at once.
  const answers = await pickOnTap(page);
  await page.click("#add");
  await expect.poll(() => answers.jsonValue()).toEqual(["tap 1: 0"]);
  await page.click("#add");
  await expect.poll(() => answers.jsonValue()).toEqual(["tap 1: 0", "tap 2: 0"]);
});

test("a window that closed without a word ends its call at the next tap after the page has the focus", async ({
  page,
}) => {
  const answers = await pickOnTap(page);
  const first = page.waitForEvent("filechooser");
  await page.click("#add");
  await first;
  await page.click("#add"); // the window may still be there
  await expect.poll(() => answers.jsonValue()).toEqual(["tap 2: 0"]);

  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const second = page.waitForEvent("filechooser");
  await page.click("#add");
  const chooser = await second;
  await chooser.setFiles({ name: "walden.epub", mimeType: "", buffer: Buffer.from("I went") });
  await expect.poll(() => answers.jsonValue()).toEqual(["tap 2: 0", "tap 1: 0", "tap 3: 1"]);
});

test("the last choice is let go before the next, so that the same file can be chosen again", async ({
  page,
}) => {
  await pickOnTap(page);
  const book = { name: "walden.epub", mimeType: "", buffer: Buffer.from("I went") };
  const choose = async (): Promise<number> => {
    const opening = page.waitForEvent("filechooser");
    await page.click("#add");
    const chooser = await opening;
    const before = await chooser
      .element()
      .evaluate((input) => (input as HTMLInputElement).files?.length ?? 0);
    await chooser.setFiles(book);
    return before;
  };
  await choose();
  expect(await choose()).toBe(0);
});

test("the file window takes one file or several, as each call asks", async ({ page }) => {
  await page.goto("/files/");
  await page.evaluate(() => {
    let taps = 0;
    document.querySelector("#add")?.addEventListener("click", () => {
      taps += 1;
      void window.filesPage.files.pick({ several: taps === 1 });
    });
  });
  const isForSeveral = async (): Promise<boolean> => {
    const opening = page.waitForEvent("filechooser");
    await page.click("#add");
    const chooser = await opening;
    await chooser.element().dispatchEvent("cancel"); // or the next tap would open none
    return chooser.isMultiple();
  };
  expect(await isForSeveral()).toBe(true);
  expect(await isForSeveral()).toBe(false);
});

test("a call without a tap rejects and says what to do", async ({ page }) => {
  page.on("filechooser", () => undefined);
  await page.goto("/files/");
  // Playwright lets the script count as a tap. The first call uses it up.
  const message = page.evaluate(() => {
    void window.filesPage.files.pick({ several: false });
    window.dispatchEvent(new Event("focus")); // so that the second call may open a window again
    return window.filesPage.files.pick({ several: false });
  });
  await expect(message).rejects.toThrow("Call pick directly in the handler of the tap");
});

for (const [where, userAgent, accept] of [
  ["a computer", devices["Desktop Chrome"].userAgent, ""],
  ["an iPhone", devices["iPhone 15"].userAgent, ""],
  [
    "a phone with Android",
    devices["Pixel 7"].userAgent,
    "application/octet-stream,application/*,text/*,font/*",
  ],
] as const) {
  test.describe(`on ${where}`, () => {
    test.use({ userAgent });

    test("the file window offers what cannot hide a book, and the page shows nothing of it", async ({
      page,
    }) => {
      await pickOnTap(page);
      const opening = page.waitForEvent("filechooser");
      await page.click("#add");
      const chooser = await opening;
      expect(await inputOf(chooser)).toEqual({ accept, hidden: true, isConnected: true });
    });
  });
}
