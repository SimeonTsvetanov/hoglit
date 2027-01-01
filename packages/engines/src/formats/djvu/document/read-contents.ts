// The contents of a book, which are packed as the lists are. Each line has a title, and the address of a page or of a site.
import type { Bytes } from "@app/core/contracts";
import type { ContentsLine } from "@app/engines/books";
import { unpackBzz } from "../coder/unpack-bzz.ts";
import { MOST_BYTES_OF_LIST, MOST_CONTENTS, MOST_DEPTH } from "../limits.ts";
import { b24 } from "./large-numbers.ts";
import type { Part } from "./read-directory.ts";

/** Reads the contents. A broken list gives the lines before the break. */
export function readContents(
  packed: Bytes,
  pages: readonly Part[],
): readonly ContentsLine<number>[] {
  const list = unpackBzz(packed, MOST_BYTES_OF_LIST);
  if (list === undefined) return [];
  const findPage = createPageFinder(pages);
  const contents: ContentsLine<number>[] = [];
  /** For each line above the next one: so many lines under it are still to come. */
  const open: number[] = [];
  let at = 2; // behind the number of all lines
  const readText = (): string => {
    const begin = at + 3;
    at = begin + b24(list, at);
    return new TextDecoder().decode(list.subarray(begin, at));
  };
  while (at < list.length && contents.length < MOST_CONTENTS) {
    const under = list[at] ?? 0;
    at += 1;
    const title = readText().replace(/\s+/g, " ").trim();
    const depth = Math.min(open.length, MOST_DEPTH);
    contents.push({ title, depth, address: findPage(readText()) });
    open.push(under);
    while (open.at(-1) === 0) open.pop();
    const last = open.length - 1;
    if (last >= 0) open[last] = (open[last] ?? 0) - 1;
  }
  return contents;
}

/** An address is the name of a page behind "#", or its number. */
function createPageFinder(pages: readonly Part[]): (address: string) => number | undefined {
  const byName = new Map(
    pages.flatMap(({ names }, page) => names.map((name) => [name, page] as const)).toReversed(),
  );
  return (address) => {
    const name = address.replace(/^#/, "");
    const named = byName.get(name);
    if (named !== undefined) return named;
    const number = /^\d+$/.test(name) ? Number(name) - 1 : -1;
    return number in pages ? number : undefined;
  };
}
