// The contents of a CHM: a page of nested lists, in which each line is an object with its name and its address.
import {
  attributeOf,
  type BookAddress,
  type ContentsLine,
  elementsIn,
  type MarkupElement,
  resolveAddress,
} from "@app/engines/books";

/** Reads the lines of the contents. */
export function readContents(
  list: MarkupElement,
  path: string,
): readonly ContentsLine<BookAddress>[] {
  const lines: ContentsLine<BookAddress>[] = [];
  // A stack and no call of itself: a hostile list may be nested without an end.
  const waiting = [{ node: list as MarkupElement | string, depth: -1 }];
  for (let next = waiting.pop(); next !== undefined; next = waiting.pop()) {
    const { node, depth } = next;
    if (typeof node === "string") continue;
    if (node.name === "object") {
      const line = readLine(node, Math.max(0, depth), path);
      if (line !== undefined) lines.push(line);
      continue;
    }
    const inside = node.name === "ul" ? depth + 1 : depth;
    for (const child of node.content.toReversed()) waiting.push({ node: child, depth: inside });
  }
  return lines;
}

function readLine(
  object: MarkupElement,
  depth: number,
  path: string,
): ContentsLine<BookAddress> | undefined {
  const values = new Map<string, string>();
  for (const param of elementsIn(object, "param")) {
    const name = attributeOf(param, "name")?.toLowerCase() ?? "";
    // The first one counts: what follows are other names of the same page.
    if (!values.has(name)) values.set(name, attributeOf(param, "value") ?? "");
  }
  const title = values.get("name")?.trim() ?? "";
  if (title === "") return undefined;
  const address = tidyAddress(values.get("local") ?? "");
  return { title, depth, address: address === "" ? undefined : resolveAddress(path, address) };
}

/**
 * Turns an address as Windows writes it into one as a page of the web has it: `mk:@MSITStore:C:\book.chm::\one\a.htm` is `/one/a.htm`.
 */
export function tidyAddress(written: string): string {
  const inside = written.replace(/^(?:mk:@MSITStore|ms-its|its)?:?.{0,500}?::(?=[\\/])/i, "");
  const cut = inside.search(/[#?]/);
  const path = cut < 0 ? inside : inside.slice(0, cut);
  return /^[a-z][a-z\d+.-]+:/i.test(path)
    ? written
    : path.replaceAll("\\", "/") + inside.slice(path.length);
}
