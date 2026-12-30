// Brings a book from its library to the shelf: which files, the files one after the other, and the import.
import type { ModuleContext, Result } from "@app/core/contracts";
import { type GivenFile, giveFile } from "@app/platform/files";
import { type NetPort, netPort } from "@app/platform/net";
import { importBooks } from "../../shell/import/index.ts";
import type { FreeBook } from "./free-book.ts";
import { findFiles, type RemoteFile } from "./libraries.ts";

/** A gigabyte for one file: the longest recording has less, and a phone could not keep more. */
const MOST_BYTES = 1024 ** 3;

/** How much of the way is over when all files have come. The rest is the shelf's. */
const WAY = 0.92;

/** What the screen adds. */
export interface FetchOptions {
  /** Hears how much of the way is over, from 0 to 1. */
  readonly onPart: (part: number) => void;
  readonly signal: AbortSignal;
}

/** The book on the shelf. */
export interface FetchedBook {
  readonly bookId: string;
  /** `false` when these very bytes were there before. */
  readonly isNew: boolean;
}

/**
 * Brings it. Nothing is sent before this is called, and nothing but the address of the file.
 *
 * @returns `undefined` when it was stopped: the shelf is as before.
 */
export async function fetchBook(
  context: ModuleContext,
  book: FreeBook,
  { onPart, signal }: FetchOptions,
): Promise<Result<FetchedBook | undefined>> {
  const net = context.bodyOf(netPort);
  const found = await findFiles(book, net);
  if (!found.ok) return found;
  const files = await bringAll(net, found.value, {
    signal,
    onPart: (part) => {
      onPart(part * WAY);
    },
  });
  if (!files.ok || files.value === undefined) {
    return files.ok ? { ok: true, value: undefined } : files;
  }
  const [answer] = await importBooks(context.contextOf("shell.import"), files.value, {
    signal,
    // The files of a recording are named for whoever keeps them, in a mixture of languages; a book to read names itself well.
    ...(book.medium === "audio" && { called: nameOf(book) }),
    onProgress: ({ part }) => {
      onPart(WAY + part * (1 - WAY));
    },
  });
  if (answer === undefined) return { ok: true, value: undefined };
  if (answer.outcome === "refused") return { ok: false, error: answer.error };
  return { ok: true, value: { bookId: answer.bookId, isNew: answer.outcome === "added" } };
}

/** Nobody is named as the author of some old tales. */
const nameOf = ({ title, author, language }: FreeBook) => ({
  title,
  authors: author === "" ? [] : [author],
  language,
});

/** One after the other: the libraries ask that nobody takes several at once. */
async function bringAll(
  net: NetPort,
  files: readonly RemoteFile[],
  { onPart, signal }: FetchOptions,
): Promise<Result<readonly GivenFile[] | undefined>> {
  const total = files.reduce((sum, { size = 0 }) => sum + size, 0);
  const brought: GivenFile[] = [];
  let before = 0;
  for (const { address, name } of files) {
    const start = before;
    const came = await net.bring({
      address,
      signal,
      maxSize: MOST_BYTES,
      onProgress: (loaded, whole) => {
        const all = total || whole;
        if (all !== undefined) onPart(Math.min(1, (start + loaded) / all));
      },
    });
    if (!came.ok) return came;
    if (came.value === undefined) return { ok: true, value: undefined };
    before += came.value.size;
    brought.push(giveFile(new File([came.value], name)));
  }
  return { ok: true, value: brought };
}
