// Where the places of linked files are remembered. Its other half is android/app/src/main/java/com/hoglit/app/copy/KeptPlaces.kt.
import { INTERNAL_ID } from "@app/core/contracts";

/** Remembers one text. */
export interface PlaceMemory {
  /** Returns the text that was kept last, or `null`. */
  readonly read: () => Promise<string | null>;
  /** Resolves when the text is safe, also from an app that ends at once. */
  readonly write: (text: string) => Promise<void>;
}

/** How a page asks Kotlin for the text: what Capacitor puts into it, as far as it is used here. */
export interface PlacesBridge {
  /** One call, one answer. It rejects when Kotlin refuses. */
  readonly nativePromise: (
    plugin: "Copy",
    method: "readPlaces" | "keepPlaces",
    options: object,
  ) => Promise<unknown>;
}

/** The key in the storage of the page. */
const PLACES = `${INTERNAL_ID}:folder:places`;

/**
 * Creates the memory in the app's own folder on the phone.
 *
 * @remarks
 * Until 0.81 the places stood in `localStorage`. A web view writes that down some seconds later, and an app that ended before had the book
 * on the shelf and did not know where it lies. What stands there is still read, until the first change writes everything anew.
 *
 * @param bridge - Without one, as when the page of the app is opened in a browser, `localStorage` is all there is.
 */
export function createPlaceMemory(
  bridge?: PlacesBridge,
  openStorage: () => Pick<Storage, "getItem" | "setItem"> = () => localStorage,
): PlaceMemory {
  const readOld = (): string | null => openStorage().getItem(PLACES);
  if (bridge === undefined) {
    return {
      read: () => Promise.resolve(readOld()),
      write: async (text) => {
        await Promise.resolve();
        openStorage().setItem(PLACES, text);
      },
    };
  }
  return {
    read: async () => {
      // because both halves are ours and are released together
      const answer = (await bridge.nativePromise("Copy", "readPlaces", {})) as {
        readonly text?: string;
      };
      return answer.text ?? readOld();
    },
    write: async (text) => {
      await bridge.nativePromise("Copy", "keepPlaces", { text });
    },
  };
}
