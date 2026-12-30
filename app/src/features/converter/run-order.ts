// One conversion, from the book in hand to the new file.
import type { Result } from "@app/core/contracts";
import type { Converted } from "@app/engines/convert";
import type { Choice } from "./choice.ts";
import { fetchConverter, type SourceBook } from "./open-source.ts";

/** The words that go into the file, in the language of the reader. */
export interface FileWords {
  readonly contents: string;
  readonly cover: string;
  /** The name of the screen, which becomes a part of the name of the file. */
  readonly screen: string | undefined;
}

/** What one conversion needs besides the book. */
export interface Order {
  readonly choice: Choice;
  readonly words: FileWords;
  readonly signal: AbortSignal;
}

/** Converts a book. The answer is `undefined` when the signal has stopped it. */
export async function runOrder(
  { publication, title, authors }: SourceBook,
  { choice, words, signal }: Order,
  onProgress: (part: number) => void,
): Promise<Result<Converted | undefined>> {
  const converter = await fetchConverter();
  if (!converter.ok) return converter;
  // The new file says what the shelf says, and not a title that only its maker understands.
  const book = { ...publication, title, authors };
  const made = { id: crypto.randomUUID(), at: new Date() };
  try {
    return await converter.value.convertBook(
      book,
      { ...choice, labels: { contents: words.contents, cover: words.cover }, made },
      { onProgress, signal },
    );
  } catch (cause) {
    // Such as a device without room in its memory for one more large picture.
    return { ok: false, error: { code: "PART_NOT_SHOWN", cause } };
  }
}
