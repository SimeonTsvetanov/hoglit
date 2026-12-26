// The kit of the format engines: what every opener promises, whatever the format. For tests only.
import * as z from "zod/mini";
import { type BookFile, type Bytes, FIRST_BYTES } from "../book-file.ts";
import type { BookOpener, OpensBooks } from "../book-opener.ts";
import { EDITION_FIELDS, type Outline } from "../edition.ts";
import type { KitCheck } from "../kit.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import type { Failure, Result } from "../result.ts";
import { assertFails, assertRejects, valueOf } from "./assertions.ts";

/** One engine, as its manifest names it, and files to try it on. */
export interface OpenerBench {
  readonly opens: OpensBooks;
  /**
   * A whole book. With a cover, if the format can have one: without it, pictures are not tried once the file is gone.
   */
  readonly sound: BookFile;
  /**
   * A whole book that is mostly pictures, or many chapters, at least ten times larger than what has to be read to open it. For a
   * format whose files have to be read whole, the reason, and the size above which they are refused: a file of that size.
   */
  readonly large: BookFile | { readonly isReadWholeBecause: string; readonly tooLarge: BookFile };
  /** Begins like a book of this format, and cannot be opened. */
  readonly damaged: BookFile;
  /** Files that are not of this engine: a sound one of every other format that the app opens, and some that are no book. At least one. */
  readonly foreign: readonly BookFile[];
}

/** Loads the opener of an engine for texts. */
export async function loadTextOpener({ opener }: OpensBooks): Promise<BookOpener> {
  const loaded = await opener();
  if (loaded.medium === "audio") throw new Error("This engine opens recordings and no texts.");
  return loaded;
}

const UNREADABLE: Failure = { code: "STORAGE_BLOCKED" };

async function firstBytesOf(file: BookFile): Promise<Bytes> {
  return valueOf(await file.read(0, FIRST_BYTES), "the first bytes of a file");
}

/** Opens the sound file for one check, and closes the book after it, as whoever opens a book has to. */
async function withBook(
  { opens, sound }: OpenerBench,
  check: (book: Publication) => Promise<void>,
): Promise<void> {
  const opener = await loadTextOpener(opens);
  const book = valueOf(await opener.open(sound), "the sound book");
  try {
    await check(book);
  } finally {
    book.close();
  }
}

async function loadChapters(book: Publication): Promise<readonly ChapterDocument[]> {
  const chapters: ChapterDocument[] = [];
  for (let chapter = 0; chapter < book.chapterCount; chapter += 1) {
    chapters.push(valueOf(await book.loadChapter(chapter), `chapter ${String(chapter)}`));
  }
  return chapters;
}

/** Returns the names that the chapters give in an attribute, each once. */
async function namesInChapters(
  book: Publication,
  attribute: "data-picture" | "data-link",
): Promise<ReadonlySet<string>> {
  const names = new Set<string>();
  // Finds the attribute however it is written, and its name only when it is written as `ChapterDocument` says.
  const written = new RegExp(`${attribute}(?:="([\\w-]+)")?`, "g");
  for (const { html } of await loadChapters(book)) {
    for (const [, name] of html.matchAll(written)) {
      if (name === undefined) {
        throw new Error(
          `A chapter has a ${attribute} that not everyone can read. ` +
            `Write ${attribute}="p3": double quotes, and only letters, digits, "-" and "_".`,
        );
      }
      names.add(name);
    }
  }
  return names;
}

/** Returns the names of all pictures that the book gives, on its cover and in its chapters. */
async function pictureNames(book: Publication): Promise<ReadonlySet<string>> {
  const names = await namesInChapters(book, "data-picture");
  return book.cover === undefined ? names : new Set([book.cover, ...names]);
}

/** Returns what finds a link. A format without links may leave it out, but not one whose chapters name some. */
function linkFinderOf({ findLink }: Publication): NonNullable<Publication["findLink"]> {
  if (findLink !== undefined) return findLink;
  throw new Error(
    'A chapter names a link, and nothing can find it. Give the publication "findLink".',
  );
}

async function checkLinks(book: Publication): Promise<void> {
  const names = await namesInChapters(book, "data-link");
  if (names.size === 0) return;
  const findLink = linkFinderOf(book);
  const { chapters } = valueOf(await book.countOutline(), "the outline");
  for (const name of names) {
    const { chapter, charactersBefore } = valueOf(await findLink(name), `link ${name}`);
    const length = chapters[chapter]?.characters;
    if (length === undefined || !(charactersBefore >= 0 && charactersBefore <= length)) {
      throw new Error(`Link ${name} leads to where the book has no text.`);
    }
  }
  await assertRejects(findLink("no-such-link"), "Asking for an unknown link");
}

/**
 * Asks for every kind of part once the file is gone; the cover stands for all pictures. What the engine has in memory
 * already it may still give.
 *
 * @param links - The names of links that the chapters gave while the file was there.
 */
async function checkWithoutFile(book: Publication, links: ReadonlySet<string>): Promise<void> {
  const answers: Result<unknown>[] = [await book.countOutline()];
  for (const name of links) answers.push(await linkFinderOf(book)(name));
  if (book.cover !== undefined) answers.push(await book.loadPicture(book.cover));
  for (let chapter = 0; chapter < book.chapterCount; chapter += 1) {
    answers.push(await book.loadChapter(chapter));
  }
  for (const answer of answers) if (!answer.ok) assertFails(answer, UNREADABLE.code);
}

async function checkPicture(book: Publication, name: string): Promise<void> {
  const { bytes, mediaType } = valueOf(await book.loadPicture(name), `picture ${name}`);
  if (bytes.length === 0 || !mediaType.startsWith("image/")) {
    throw new Error(`Picture ${name} is empty, or its type "${mediaType}" is not of a picture.`);
  }
  const again = valueOf(await book.loadPicture(name), `picture ${name} again`);
  if (again.bytes.buffer === bytes.buffer) {
    throw new Error(`The book keeps the bytes of picture ${name}, which belong to who asked.`);
  }
}

function checkOutline(outline: Outline, chapterCount: number): void {
  // What the edition could not store is no outline: a count that is not whole, or below 0.
  const mistake = z.safeParse(EDITION_FIELDS.outline, outline).error;
  if (mistake !== undefined) {
    throw new Error(`An edition could not store the outline. ${z.prettifyError(mistake)}`);
  }
  const { chapters, contents } = outline;
  if (chapters.length !== chapterCount) {
    throw new Error(
      `The outline has ${String(chapters.length)} chapters, the book ${String(chapterCount)}.`,
    );
  }
  for (const { title, chapter, charactersBefore } of contents) {
    const length = chapters[chapter]?.characters;
    if (length === undefined || charactersBefore > length) {
      throw new Error(`"${title}" in the contents begins where the book has no text.`);
    }
  }
}

/**
 * Everything an opener promises.
 *
 * @example
 * it.each(OPENER_KIT)("$promise", ({ run }) => run({ opens, sound, large, damaged, foreign }));
 */
export const OPENER_KIT: readonly KitCheck<OpenerBench>[] = [
  {
    promise: "knows its files by their first bytes, a damaged one too",
    run: async ({ opens, sound, damaged }: OpenerBench): Promise<void> => {
      const knows = await opens.knows();
      for (const [name, file] of Object.entries({ sound, damaged })) {
        if (!knows(await firstBytesOf(file))) throw new Error(`The ${name} file is unknown.`);
      }
    },
  },
  {
    promise: "says no to a file that is not its own and to an empty one, and bears a short one",
    run: async ({ opens, sound, foreign }: OpenerBench): Promise<void> => {
      if (foreign.length === 0) {
        throw new Error(
          'Nothing in "foreign" shows that the engine says no. Add a file of another format, or one that is no book.',
        );
      }
      const knows = await opens.knows();
      for (const [index, file] of foreign.entries()) {
        if (knows(await firstBytesOf(file))) {
          throw new Error(`The file at ${String(index)} in "foreign" is taken for one of its own.`);
        }
      }
      const firstBytes = await firstBytesOf(sound);
      if (knows(firstBytes.slice(0, 0))) throw new Error("An empty file is known.");
      // Any answer will do here, but no throw: every engine is asked about every file, so it would stop all formats.
      for (let length = 1; length < firstBytes.length; length += 1) {
        knows(firstBytes.slice(0, length));
      }
    },
  },
  {
    promise: "opens a large book without reading most of it, or refuses it before it reads it",
    run: async ({ opens, large: given }: OpenerBench): Promise<void> => {
      const large = "tooLarge" in given ? given.tooLarge : given;
      let bytesRead = 0;
      const read: BookFile["read"] = async (from, to) => {
        const part = await large.read(from, to);
        if (part.ok) bytesRead += part.value.length;
        return part;
      };
      const opener = await loadTextOpener(opens);
      const opened = await opener.open({ size: large.size, read });
      if ("tooLarge" in given) assertFails(opened, "READER_FILE_TOO_LARGE");
      else valueOf(opened, "the large book").close();
      if (bytesRead > large.size / 2) {
        throw new Error(`It read ${String(bytesRead)} of ${String(large.size)} bytes to open it.`);
      }
    },
  },
  {
    promise:
      "gives each chapter, the same however often it is asked for, and refuses one that is not there",
    run: (bench: OpenerBench): Promise<void> =>
      withBook(bench, async (book) => {
        const once = await loadChapters(book);
        if (once.length === 0) throw new Error("The book has no chapter.");
        if (JSON.stringify(await loadChapters(book)) !== JSON.stringify(once)) {
          throw new Error("A chapter was another one the second time.");
        }
        for (const chapter of [-1, 0.5, book.chapterCount]) {
          await assertRejects(book.loadChapter(chapter), `Asking for chapter ${String(chapter)}`);
        }
      }),
  },
  {
    promise:
      "gives every picture that the cover or a chapter names, keeps none, and refuses any other name",
    run: (bench: OpenerBench): Promise<void> =>
      withBook(bench, async (book) => {
        for (const name of await pictureNames(book)) await checkPicture(book, name);
        await assertRejects(book.loadPicture("no-such-picture"), "Asking for an unknown picture");
      }),
  },
  {
    promise: "leads every link of a chapter to a letter of the book, and refuses any other name",
    run: (bench: OpenerBench): Promise<void> => withBook(bench, checkLinks),
  },
  {
    promise: "counts an outline that fits the chapters",
    run: (bench: OpenerBench): Promise<void> =>
      withBook(bench, async (book) => {
        checkOutline(valueOf(await book.countOutline(), "the outline"), book.chapterCount);
      }),
  },
  {
    promise: "answers a damaged file with a failure, and does not throw",
    run: async ({ opens, damaged }: OpenerBench): Promise<void> => {
      const opened = await (await loadTextOpener(opens)).open(damaged);
      if (opened.ok) throw new Error("The damaged file was opened.");
    },
  },
  {
    promise: "hands on the failure of a file that cannot be read, also while the book is open",
    run: async ({ opens, sound, ...bench }: OpenerBench): Promise<void> => {
      let isGone = true;
      const read: BookFile["read"] = (from, to) =>
        isGone ? Promise.resolve({ ok: false, error: UNREADABLE }) : sound.read(from, to);
      const file: BookFile = { size: sound.size, read };
      assertFails(await (await loadTextOpener(opens)).open(file), UNREADABLE.code);
      isGone = false;
      await withBook({ ...bench, opens, sound: file }, async (book) => {
        const links = await namesInChapters(book, "data-link");
        isGone = true;
        await checkWithoutFile(book, links);
      });
    },
  },
  {
    promise: "keeps two open books apart",
    run: (bench: OpenerBench): Promise<void> =>
      withBook(bench, async (first) => {
        // Opens a second book and closes it. A book is added while another one is being read.
        await withBook(bench, () => Promise.resolve());
        await loadChapters(first);
      }),
  },
  {
    promise: "refuses every call once it is closed, and can be closed twice",
    run: (bench: OpenerBench): Promise<void> =>
      withBook(bench, async (book) => {
        const names = await pictureNames(book);
        const links = await namesInChapters(book, "data-link");
        book.close(); // and `withBook` closes it the second time
        await assertRejects(book.loadChapter(0), "Reading a chapter of a closed book");
        await assertRejects(book.countOutline(), "Counting the outline of a closed book");
        for (const name of names) {
          await assertRejects(book.loadPicture(name), `Reading picture ${name} of a closed book`);
        }
        for (const name of links) {
          await assertRejects(linkFinderOf(book)(name), `Finding link ${name} of a closed book`);
        }
      }),
  },
];
