// The folder that the reader has chosen for books on Android. Its other half is
// android/app/src/main/java/com/hoglit/app/files/FolderPlugin.kt.
import { type FilePlace, INTERNAL_ID } from "@app/core/contracts";
import { readFrom } from "./file-at-place.ts";
import type { BookFolder, FoundFiles, GivenFile } from "./port.ts";

/** How a page asks Kotlin about the folder: what Capacitor puts into it, as far as it is used here. */
export interface FolderBridge {
  /** One call, one answer. It rejects when Kotlin refuses. */
  readonly nativePromise: (
    plugin: "Folder",
    method: "choose" | "look" | "leave" | "add",
    options: object,
  ) => Promise<unknown>;
}

type Method = Parameters<FolderBridge["nativePromise"]>[1];

/** What Kotlin says about the folder: nothing when there is none. */
interface Folder {
  readonly name?: string;
  readonly files?: readonly FolderFile[];
  /** Whether the app may put a file into it. A folder that was chosen with a version before 0.47 is for reading only. */
  readonly canWrite?: boolean;
  /** The names of the picked files that could not be copied. */
  readonly failed?: readonly string[];
}

interface FolderFile {
  readonly name: string;
  readonly address: string;
  readonly size: number;
  /** The folder inside the chosen one in which it lies. */
  readonly folder: string;
}

/** What can be a book, by its ending. A folder for books often holds pictures and lists too, and nobody wants to hear of each: a text or a page is added by hand. */
const BOOK_NAME =
  /\.(epub|fb2|fb2\.zip|mobi|prc|azw|azw3|cbz|cbr|cb7|cbt|pdf|docx|odt|rtf|sfb|sfb\.zip|mp3|m4b|m4a)$/i;

/** Under this key stand the files that need not come again. */
const GIVEN = `${INTERNAL_ID}:folder:given`;

/** Under this key stand the first new file, and how often it was the first. */
const TRIED = `${INTERNAL_ID}:folder:tried`;

/** How often the app may end at the same file. More than for a shared one: a reader may close the app during a long recording. */
const MOST_TRIES = 5;

/** Where the page remembers a few words. A test gives its own. */
type Memory = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Makes the folder of the Android app. */
export function createBookFolder(
  bridge: FolderBridge,
  openMemory: () => Memory = () => localStorage,
): BookFolder {
  const ask = async (method: Method, options: object = {}): Promise<Folder> => {
    // because both halves are ours and are released together
    const answer = (await bridge.nativePromise("Folder", method, options)) as Folder | undefined;
    return answer ?? {};
  };
  const choose = async (): Promise<boolean> => {
    if ((await ask("choose")).name === undefined) return false;
    openMemory().removeItem(GIVEN);
    openMemory().removeItem(TRIED);
    return true;
  };
  return {
    name: async () => (await ask("look")).name,
    choose,
    add: async (notice) => {
      let picked = await ask("add", { notice });
      // Chosen for reading only, by an earlier version: the reader gives it once more, and then picks.
      if (picked.canWrite === false && (await choose())) picked = await ask("add", { notice });
      return givePicked(picked, openMemory());
    },
    leave: async () => {
      await ask("leave");
    },
    findNew: async () => {
      const { files = [] } = await ask("look", { withFiles: true });
      return findIn(
        files.filter(({ name }) => BOOK_NAME.test(name)),
        openMemory(),
      );
    },
  };
}

const readGiven = (memory: Memory): string[] =>
  (memory.getItem(GIVEN) ?? "").split("\n").filter(Boolean);

/** Writes down that these need not come again. */
function settleIn(memory: Memory, places: readonly FilePlace[]): void {
  // Added to those of before: a folder in it that does not answer today is there again tomorrow.
  memory.setItem(GIVEN, [...new Set([...readGiven(memory), ...places.map(markOf)])].join("\n"));
  memory.removeItem(TRIED);
}

/**
 * Gives what the reader has just picked, as it lies in the folder now. Every file comes, whatever its ending and also when it
 * was settled before: the reader has asked for it.
 */
function givePicked({ files = [], failed = [] }: Folder, memory: Memory): FoundFiles {
  return {
    files: files.map(giveFromFolder),
    refused: failed.map((name) => ({ name, error: { code: "FILE_NOT_READ" } })),
    settle: (settled) => {
      settleIn(
        memory,
        settled.flatMap(({ place }) => place ?? []),
      );
    },
    done: () => {
      memory.removeItem(TRIED);
    },
  };
}

/** Finds what is new among the books of the folder. */
function findIn(books: readonly FolderFile[], memory: Memory): FoundFiles {
  const settle = (places: readonly FilePlace[]): void => {
    settleIn(memory, places);
  };
  const given = new Set(readGiven(memory));
  const fresh = books.filter((file) => !given.has(markOf(file)));
  const [first] = fresh;
  const isStuck = first !== undefined && countTry(markOf(first), memory) > MOST_TRIES;
  if (isStuck) settle([first]);
  return {
    files: fresh.slice(isStuck ? 1 : 0).map(giveFromFolder),
    refused: isStuck ? [{ name: first.name, error: { code: "FILE_NOT_READ" } }] : [],
    settle: (files) => {
      settle(files.flatMap(({ place }) => place ?? []));
    },
    done: () => {
      memory.removeItem(TRIED);
    },
  };
}

/** Counts how often this file was the first new one in a row, while nothing was settled and no import has ended. */
function countTry(mark: string, memory: Memory): number {
  const [before, count] = (memory.getItem(TRIED) ?? "").split("\n");
  const tries = before === mark ? Number(count) + 1 : 1;
  memory.setItem(TRIED, `${mark}\n${String(tries)}`);
  return tries;
}

/** Tells one file from another, and from itself after a change. No address holds a space. */
const markOf = ({ address, size }: FilePlace): string => `${String(size)} ${address}`;

function giveFromFolder({ name, folder, address, size }: FolderFile): GivenFile {
  return { name, folder, ...readFrom({ address, size }) };
}
