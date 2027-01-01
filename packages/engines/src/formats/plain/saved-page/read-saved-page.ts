// Opens a web page that a browser saved in one file (MHTML). The page is read like any page of HTML; its pictures and its style sheets lie
// beside it in the file, and it calls them by their addresses on the web. Nothing is fetched from there.
import type { Bytes, Result } from "@app/core/contracts";
import {
  attributeOf,
  decodeText,
  elementsIn,
  failDamaged,
  findPictureType,
  guessEncoding,
  readHtml,
  type WrittenPictures,
  type WrittenText,
} from "@app/engines/books";
import { createOwnPictures } from "../own-pictures.ts";
import { readPage } from "../read-page.ts";
import { readParts, type SavedPart } from "./read-parts.ts";

/** A saved page, ready to be published. */
export interface SavedPage {
  readonly text: WrittenText;
  readonly pictures: WrittenPictures;
}

/** Says by its first lines whether a file is a saved page. */
export function isSavedPage(beginning: string): boolean {
  const head = /^\s*(?:[\w-]+:[^\n]*\n(?:[ \t][^\n]*\n)*)+/.exec(beginning)?.[0] ?? "";
  return (
    /^mime-version:/im.test(head) && /^content-type:\s*(?:multipart\/|text\/html)/im.test(head)
  );
}

/** Reads the page, its style sheets and its pictures. */
export function readSavedPage(file: Bytes): Result<SavedPage> {
  const parts = readParts(file);
  const page = parts.find(({ type }) => type === "text/html" || type === "application/xhtml+xml");
  if (page === undefined) return failDamaged("There is no page in the file.");
  const html = readText(page);
  const find = createPartFinder(parts, page, html);
  const text = readPage(html);
  const styles = elementsIn(readHtml(html), "link")
    .filter((link) => attributeOf(link, "rel")?.toLowerCase() === "stylesheet")
    .map((link) => find(attributeOf(link, "href") ?? ""))
    .filter((part) => part?.type === "text/css")
    .map((part) => (part === undefined ? "" : readText(part)));
  return {
    ok: true,
    value: {
      text: { ...text, format: "mhtml", styles: [...styles, ...text.styles] },
      pictures: createSavedPictures(find),
    },
  };
}

function readText(part: SavedPart): string {
  const bytes = part.read();
  return decodeText(bytes, part.charset ?? guessEncoding(bytes));
}

type FindPart = (address: string) => SavedPart | undefined;

/** Finds a part by an address as the page writes it: whole, or from the place of the page on. */
function createPartFinder(parts: readonly SavedPart[], page: SavedPart, html: string): FindPart {
  const byAddress = new Map(
    parts.flatMap((part) => part.addresses.map((address) => [address, part] as const)),
  );
  const [base] = elementsIn(readHtml(html), "base");
  const from = (base && attributeOf(base, "href")) ?? page.addresses[0];
  return (address) => {
    const written = address.trim();
    return byAddress.get(written) ?? byAddress.get(resolve(written, from) ?? "");
  };
}

function resolve(address: string, from: string | undefined): string | undefined {
  return URL.canParse(address, from) ? new URL(address, from).href : undefined;
}

/** The pictures in the file, and those that the page carries in itself. */
function createSavedPictures(find: FindPart): WrittenPictures {
  const own = createOwnPictures();
  const names = new Map<SavedPart, string>();
  const byName = new Map<string, SavedPart>();
  return {
    nameOf: (address) => {
      const part = find(address);
      if (part?.type.startsWith("image/") !== true) return own.nameOf(address);
      const name = names.get(part) ?? `s${String(names.size)}`;
      names.set(part, name);
      byName.set(name, part);
      return name;
    },
    load: (name) => {
      const part = byName.get(name);
      if (part === undefined) return own.load(name);
      const bytes = part.read();
      if (bytes.length === 0) return Promise.resolve(failDamaged(`The picture ${name} is empty.`));
      const mediaType = findPictureType(bytes) ?? part.type;
      return Promise.resolve({ ok: true, value: { bytes, mediaType } });
    },
  };
}
