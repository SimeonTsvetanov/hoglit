// The file in which the notes go out. It is Markdown: a text that every phone opens, and that note apps take in.
import { comparePlaces } from "../locator/index.ts";
import type { KeptNote } from "./records.ts";

/** A book with the notes that go out. */
export interface NotedBook {
  readonly title: string;
  readonly authors: readonly string[];
  readonly notes: readonly KeptNote[];
}

/** What the language of the app gives to the file. */
export interface NotesWording {
  /** Says where in the book a note is, such as "Chapter 3 · 24 December 2026". */
  readonly describe: (note: KeptNote) => string;
  /** Stands before the place of a bookmark. */
  readonly bookmark: string;
}

/** What Markdown would read as a sign of its own in the words of a book or a reader. */
const SIGNS = /[\\`*_[\]<>#|~]/g;

const plain = (text: string): string => text.replace(SIGNS, String.raw`\$&`);

/** Writes each line as a quotation. */
const quoted = (text: string): string =>
  plain(text)
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");

/**
 * Writes the notes of these books, each book under its title and in the order of its text: the words of the book as a
 * quotation, below them what the reader has written, and then where it is.
 */
export function writeNotes(books: readonly NotedBook[], wording: NotesWording): string {
  const parts = books.map(({ title, authors, notes }) => {
    const head = [`# ${plain(title)}`, ...(authors.length > 0 ? [plain(authors.join(", "))] : [])];
    const inOrder = notes.toSorted((one, other) => comparePlaces(one.from, other.from));
    return [...head, ...inOrder.map((note) => writeNote(note, wording))].join("\n\n");
  });
  return `${parts.join("\n\n")}\n`;
}

function writeNote(note: KeptNote, { describe, bookmark }: NotesWording): string {
  const place = plain(describe(note));
  return [
    ...(note.quote === "" ? [] : [quoted(note.quote)]),
    ...(note.text === undefined ? [] : [plain(note.text)]),
    `— ${note.what === "bookmark" ? `${bookmark} · ${place}` : place}`,
  ].join("\n\n");
}
