// The web body keeps every promise of the files kit in a real browser. The taps and the file window are real; what is
// dragged is played by the page. drag.spec.ts and outside.spec.ts drag for real.
import { FILES_KIT, type HeldFile } from "@app/platform/files/kit";
import type { FileChooser, Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

/** Lets the page tap its button and choose in the file window. */
async function openPage(page: Page): Promise<void> {
  const opened: FileChooser[] = [];
  page.on("filechooser", (chooser) => opened.push(chooser));
  await page.exposeFunction("tapAdd", () => page.click("#add"));
  await page.exposeFunction("chooseFiles", async (chosen: readonly HeldFile[]) => {
    await expect.poll(() => opened.length, "The file window did not open").toBe(1);
    const chooser = opened.pop();
    if (chosen.length === 0) {
      // Playwright holds the real window back and cannot close it, so it says what the browser would.
      await chooser?.element().dispatchEvent("cancel");
      return;
    }
    await chooser?.setFiles(
      chosen.map(({ name, text }) => ({ name, mimeType: "", buffer: Buffer.from(text) })),
    );
  });
  await page.goto("/files/");
}

test.beforeEach(({ page }) => openPage(page));

for (const { promise } of FILES_KIT) {
  test(`the web body ${promise}`, ({ page }) =>
    page.evaluate((one) => window.filesPage.runPromise(one, "real"), promise));
}

// Without this test a runner that never ran a promise would look the same as a body that keeps them all.
test("a body that never tells its receivers fails the kit in the browser too", async ({ page }) => {
  const run = page.evaluate(() =>
    window.filesPage.runPromise(
      "refuses a folder by its name, and still delivers the files beside it",
      "broken",
    ),
  );
  await expect(run).rejects.toThrow("The deliveries should be");
});
