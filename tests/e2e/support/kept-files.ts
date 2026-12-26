// What the app has written to the device by now. A test that starts the app anew waits for this first: what a reader does is
// seen at once, and written a moment later.
import { INTERNAL_ID } from "@app/core/contracts";
import type { Page } from "@playwright/test";

/** Returns the names of the files that the app keeps: those of the books and of the reader's own fonts. */
export const keptFileNames = (page: Page): Promise<string[]> =>
  page.evaluate(async (folder) => {
    const own = await (await navigator.storage.getDirectory()).getDirectoryHandle(folder);
    const files = await own.getDirectoryHandle("files");
    const names: string[] = [];
    for await (const name of files.keys()) names.push(name);
    return names;
  }, INTERNAL_ID);
