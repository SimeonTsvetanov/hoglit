// The folder that the reader has chosen for books on Android. Its other half is
// android/app/src/main/java/com/hoglit/app/files/FolderPlugin.kt.
import { INTERNAL_ID } from "@app/core/contracts";
import { readFrom } from "./file-at-place.ts";
import type { BookFolder, GivenFile } from "./port.ts";

/** How a page asks Kotlin about the folder: what Capacitor puts into it, as far as it is used here. */
export interface FolderBridge {
  /** One call, one answer. It rejects when Kotlin refuses. */
  readonly nativePromise: (
    plugin: "Folder",
    method: "choose" | "look" | "leave",
    options: object,
  ) => Promise<unknown>;
}

/** What Kotlin says about the folder: nothing when there is none. */
interface Folder {
  readonly name?: string;
  readonly files?: readonly FolderFile[];
}

interface FolderFile {
  readonly name: string;
  readonly address: string;
  readonly size: number;
  /** The folder inside the chosen one in which it lies. */
  readonly folder: string;
}

/** What can be a book, by its ending. A folder for books often holds pictures and lists too, and nobody wants to hear of each. */
const BOOK_NAME = /\.(epub|mp3|m4b|m4a)$/i;

/** Under this key stand the files that were found before. */
const GIVEN = `${INTERNAL_ID}:folder:given`;

/** Where the page remembers a few words. A test gives its own. */
type Memory = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Makes the folder of the Android app. */
export function createBookFolder(
  bridge: FolderBridge,
  openMemory: () => Memory = () => localStorage,
): BookFolder {
  const ask = async (method: "choose" | "look" | "leave", withFiles = false): Promise<Folder> => {
    // because both halves are ours and are released together
    const answer = (await bridge.nativePromise("Folder", method, { withFiles })) as
      Folder | undefined;
    return answer ?? {};
  };
  return {
    name: async () => (await ask("look")).name,
    choose: async () => {
      if ((await ask("choose")).name === undefined) return false;
      openMemory().removeItem(GIVEN);
      return true;
    },
    leave: async () => {
      await ask("leave");
    },
    findNew: async () => {
      const { files = [] } = await ask("look", true);
      const books = files.filter(({ name }) => BOOK_NAME.test(name));
      const memory = openMemory();
      const given = new Set((memory.getItem(GIVEN) ?? "").split("\n"));
      return {
        files: books.filter((file) => !given.has(markOf(file))).map(giveFromFolder),
        done: () => {
          memory.setItem(GIVEN, books.map(markOf).join("\n"));
        },
      };
    },
  };
}

/** Tells one file from another, and from itself after a change. No address holds a space. */
const markOf = ({ address, size }: FolderFile): string => `${String(size)} ${address}`;

function giveFromFolder({ name, folder, address, size }: FolderFile): GivenFile {
  return { name, folder, ...readFrom({ address, size }) };
}
