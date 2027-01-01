// What the file says of the book: its title and who wrote it. They stand among the notes of the first page, in the brackets of Lisp.
import { cleanTitle, splitAuthors } from "@app/engines/books";
import { unpackBzz } from "../coder/unpack-bzz.ts";
import type { Chunk } from "../document/read-chunks.ts";
import { MOST_BYTES_OF_LIST } from "../limits.ts";

/** What stands in the file about the book. */
export interface DjvuInfo {
  readonly title: string;
  readonly authors: readonly string[];
}

/** Reads the title and the authors from the first page. Most files have neither. */
export function readInfo(chunks: readonly Chunk[]): DjvuInfo {
  const said = new Map<string, string>();
  for (const { name, bytes } of chunks) {
    if (name !== "ANTa" && name !== "ANTz") continue;
    const notes = name === "ANTa" ? bytes : unpackBzz(bytes, MOST_BYTES_OF_LIST);
    for (const [key, value] of findPairs(new TextDecoder().decode(notes))) said.set(key, value);
  }
  return {
    title: cleanTitle(said.get("title") ?? ""),
    authors: splitAuthors(said.get("author") ?? ""),
  };
}

/** Finds `(title "The sea")` behind `(metadata`. */
function findPairs(notes: string): readonly (readonly [string, string])[] {
  const begin = notes.indexOf("(metadata");
  if (begin < 0) return [];
  const pairs = notes.slice(begin).matchAll(/\(\s*([A-Za-z]+)\s+"((?:[^"\\]|\\[^])*)"\s*\)/g);
  return [...pairs].map(([, key = "", value = ""]) => [key.toLowerCase(), unescape(value).trim()]);
}

/** Behind a "\" stands a sign that means something else, or the number of a byte. */
function unescape(value: string): string {
  return value.replace(
    /((?:\\[0-7]{3})+)|\\([^])/g,
    (_, numbers: string | undefined, sign: string) => {
      if (numbers === undefined) return /[nrt]/.test(sign) ? " " : sign;
      const bytes = numbers.match(/[0-7]{3}/g)?.map((number) => Number.parseInt(number, 8)) ?? [];
      return new TextDecoder().decode(Uint8Array.from(bytes));
    },
  );
}
