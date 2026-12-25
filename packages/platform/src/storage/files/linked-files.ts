// The body for files in an app that may read a folder of the reader. What lies there is not copied: its fingerprint and its place
// are remembered. Everything else, such as covers, lies in the private folder as in a browser.
import { type BookFile, type FilePlace, INTERNAL_ID } from "@app/core/contracts";
import { attempt } from "../device.ts";
import type { MeasuringFiles, StoredFile, StoredFilesPort } from "./port.ts";

/** What the body is made of. */
interface LinkedFilesOptions {
  /** Where copies lie. */
  readonly copies: MeasuringFiles;
  /** Opens the file at a place; `undefined` when it is gone or another one. */
  readonly openPlace: (place: FilePlace) => Promise<BookFile | undefined>;
  /** Where the places are remembered; by default the storage of the page for a few words. */
  readonly openMemory?: () => Pick<Storage, "getItem" | "setItem">;
}

/** Under this key stand the places, each under the fingerprint of its file. */
const PLACES = `${INTERNAL_ID}:folder:places`;

type Places = Readonly<Record<string, FilePlace>>;

/**
 * Makes the body of an app that has both.
 *
 * @example
 * startApp({ storedFiles: createLinkedFiles({ copies: createPrivateFolder(), openPlace }) });
 */
export function createLinkedFiles({
  copies,
  openPlace,
  openMemory = () => localStorage,
}: LinkedFilesOptions): StoredFilesPort {
  // because only this file writes under the key
  const readPlaces = (): Places => JSON.parse(openMemory().getItem(PLACES) ?? "{}") as Places;
  const writePlaces = (places: Places): void => {
    openMemory().setItem(PLACES, JSON.stringify(places));
  };
  return {
    ...copies,
    keep: async (source) => {
      const { place } = source;
      if (place === undefined) return copies.keep(source);
      const known = findByPlace(readPlaces(), place);
      // Read once is enough: the whole folder is looked through again and again, and a recording has hundreds of megabytes.
      if (known !== undefined) {
        return { ok: true, value: { fingerprint: known, bytes: place.size } };
      }
      const measured = await copies.measure(source);
      if (!measured.ok) return measured;
      const { fingerprint } = measured.value;
      const copy = await copies.open(fingerprint);
      // A copy that is there already stays the one that is read.
      if (!copy.ok || copy.value !== undefined) return copy.ok ? measured : copy;
      return attempt<StoredFile>(() => {
        writePlaces({ ...readPlaces(), [fingerprint]: place });
        return Promise.resolve(measured.value);
      });
    },
    open: async (fingerprint) => {
      const copy = await copies.open(fingerprint);
      if (!copy.ok || copy.value !== undefined) return copy;
      const place = readPlaces()[fingerprint];
      const file = place && (await openPlace(place));
      return { ok: true, value: file && { ...file, blob: undefined } };
    },
    remove: async (fingerprint) => {
      const removed = await copies.remove(fingerprint);
      if (!removed.ok) return removed;
      return attempt(() => {
        const others = Object.entries(readPlaces()).filter(([known]) => known !== fingerprint);
        writePlaces(Object.fromEntries(others));
        return Promise.resolve();
      });
    },
    list: async () => {
      const copied = await copies.list();
      if (!copied.ok) return copied;
      const linked = Object.entries(readPlaces()).map(([fingerprint, { size }]) => ({
        fingerprint,
        bytes: size,
      }));
      return { ok: true, value: [...copied.value, ...linked] };
    },
  };
}

/** The fingerprint of what lies at this place, when it was read before and still has the same size. */
const findByPlace = (places: Places, { address, size }: FilePlace): string | undefined =>
  Object.entries(places).find(([, place]) => place.address === address && place.size === size)?.[0];
