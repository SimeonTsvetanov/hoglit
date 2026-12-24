// Runs in Node: a sample of one chapter that a spec writes itself, for what no book on the shelf shows.
import type { Page } from "@playwright/test";
import type { SampleFiles } from "./sample-files.ts";

const PATH = "chapter.xhtml";

/** Shows a chapter through the door of the module, as the app does. */
export async function showChapter(
  page: Page,
  markup: string,
  others: SampleFiles = {},
): Promise<void> {
  const files = { ...others, [PATH]: Buffer.from(markup).toString("base64") };
  await page.evaluate((opening) => window.bookPages.open(opening), { files, chapters: [PATH] });
}
