// Opens made-up texts, for the tests of this engine.
import type { Bytes, Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf, fileOf, outlineOf } from "@app/engines/books/kit";
import { plainOpener } from "../opener.ts";

/** Returns a text as a file in UTF-8. */
export const encode = (text: string): Bytes => new TextEncoder().encode(text);

/** Opens a text, or the bytes of a file. */
export async function openPlain(text: string | Bytes): Promise<Publication> {
  const bytes = typeof text === "string" ? encode(text) : text;
  return valueOf(await plainOpener.open(fileOf(bytes)), "the made-up text");
}

/** Returns what becomes of a text that is one chapter. */
export async function bodyOfText(text: string): Promise<string> {
  return bodyOf(await chapterOf(await openPlain(text)));
}

/** Returns the lines of the contents, each with its depth and its chapter. */
export async function contentsOf(text: string): Promise<readonly (readonly unknown[])[]> {
  const { contents } = await outlineOf(await openPlain(text));
  return contents.map(({ title, depth, chapter }) => [title, depth, chapter]);
}
