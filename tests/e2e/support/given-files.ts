// Files that a spec hands over to the shelf, and the way through the file window.
import { fileURLToPath } from "node:url";
import type { Locator, Page } from "@playwright/test";
import { type MadeSound, makeMp3, readBook, type SoundBookName } from "@app/samples";

/** A file for the file window. */
export interface FileToPick {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

const fileOf = (name: string, content: Uint8Array | string): FileToPick => ({
  name,
  mimeType: "",
  buffer: Buffer.from(content),
});

/** Returns the file of a sample book. */
export const sample = (name: SoundBookName): FileToPick => fileOf(`${name}.epub`, readBook(name));

/** Returns an MP3 file of silence. */
export const recording = (name: string, sound: MadeSound): FileToPick =>
  fileOf(name, makeMp3(sound));

/** Returns a file that no engine knows, so the shelf refuses it: a 0 stands in no text. */
export const letter = (name = "letter.txt"): FileToPick => fileOf(name, "\0Dear reader");

/** Picks files as a reader does: with the empty book on the shelf, in the language that the page has. */
export async function pick(
  page: Page,
  files: readonly FileToPick[],
  add: RegExp | string = /^(Add book|Добави книга)$/,
): Promise<void> {
  const opened = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: add }).click();
  await (await opened).setFiles([...files]);
}

const ENGLISH = fileURLToPath(
  new URL("../../../app/public/dictionaries/english.zip", import.meta.url),
);

/** Lets our dictionary come to a test page: what lies in app/public/ is only beside the app as it ships. */
export const serveDictionary = (page: Page): Promise<unknown> =>
  page.route("**/dictionaries/english.zip", (route) => route.fulfill({ path: ENGLISH }));

/** Returns the note that says how many books are new. It leaves by itself. */
export const noteOn = (shelf: Locator): Locator => shelf.locator(".library-added");

/** Returns the answers on the card of the shelf, one for each file that did not become a new book. */
export const answersOn = (shelf: Locator): Locator => shelf.locator(".library-answer");
