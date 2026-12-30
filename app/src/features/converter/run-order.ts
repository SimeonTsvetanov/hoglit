// One conversion, from the book in hand to the new file.
import type { Failure, Result } from "@app/core/contracts";
import { isSoundTarget } from "@app/core/convert";
import {
  type Followed,
  loadConverter,
  loadSoundConverter,
  type Report,
  type SoundReport,
} from "@app/engines/convert";
import type { OutgoingFile } from "@app/platform/files";
import type { Choice } from "./choice.ts";
import {
  fetchConverter,
  type PageSource,
  type SoundSource,
  type SourceBook,
} from "./open-source.ts";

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

/** The new file, and what was done for it. */
export interface MadeFile {
  readonly file: OutgoingFile["content"];
  readonly report:
    ({ readonly medium: "text" } & Report) | ({ readonly medium: "audio" } & SoundReport);
}

type Answer = Result<MadeFile | undefined>;

/** Converts a book. The answer is `undefined` when the signal has stopped it. */
export async function runOrder(
  book: SourceBook,
  order: Order,
  onProgress: (part: number) => void,
): Promise<Answer> {
  try {
    const followed = { onProgress, signal: order.signal };
    return await (book.medium === "audio"
      ? convertRecording(book, order, followed)
      : convertPages(book, order, followed));
  } catch (cause) {
    // Such as a device without room in its memory for one more large picture.
    return failWith(cause);
  }
}

const failWith = (cause: unknown): { readonly ok: false; readonly error: Failure } => ({
  ok: false,
  error: { code: "PART_NOT_SHOWN", cause },
});

async function convertPages(
  { publication, title, authors }: PageSource,
  { choice: { target, repairFor }, words }: Order,
  followed: Followed,
): Promise<Answer> {
  if (isSoundTarget(target)) return failWith("A book with pages has no sound.");
  const converter = await fetchConverter(loadConverter);
  if (!converter.ok) return converter;
  // The new file says what the shelf says, and not a title that only its maker understands.
  const book = { ...publication, title, authors };
  const made = { id: crypto.randomUUID(), at: new Date() };
  const labels = { contents: words.contents, cover: words.cover };
  const done = await converter.value.convertBook(
    book,
    { target, repairFor, labels, made },
    followed,
  );
  if (!done.ok || done.value === undefined) return done as Result<undefined>;
  const { file, report } = done.value;
  return { ok: true, value: { file, report: { medium: "text", ...report } } };
}

async function convertRecording(
  { file, sound, title, authors }: SoundSource,
  { choice: { target } }: Order,
  followed: Followed,
): Promise<Answer> {
  if (!isSoundTarget(target)) return failWith("A recording has no pages.");
  const converter = await fetchConverter(loadSoundConverter);
  if (!converter.ok) return converter;
  const named = { ...sound, title, authors };
  const done = await converter.value.convertSound(file, named, target, followed);
  if (!done.ok || done.value === undefined) return done as Result<undefined>;
  const { file: made, report } = done.value;
  return { ok: true, value: { file: made, report: { medium: "audio", ...report } } };
}
