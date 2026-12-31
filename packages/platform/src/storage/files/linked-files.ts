// The body for files in an app that may read a folder of the reader. What lies there is not copied: its fingerprint and its place
// are remembered. Everything else, such as covers, lies in the private folder as in a browser.
import type { BookFile, FilePlace } from "@app/core/contracts";
import { attempt } from "../device.ts";
import type { PlaceMemory } from "./place-memory.ts";
import type { MeasuringFiles, StoredFile, StoredFilesPort } from "./port.ts";

export { createPlaceMemory } from "./place-memory.ts";
export type { PlaceMemory, PlacesBridge } from "./place-memory.ts";

/** What the body is made of. */
interface LinkedFilesOptions {
  /** Where copies lie. */
  readonly copies: MeasuringFiles;
  /** Opens the file at a place; `undefined` when it is gone or another one. */
  readonly openPlace: (place: FilePlace) => Promise<BookFile | undefined>;
  /** Where the places are remembered. */
  readonly memory: PlaceMemory;
}

/** Each under the fingerprint of its file, or a list of them when the reader has it twice. */
type Places = Readonly<Record<string, FilePlace | readonly FilePlace[]>>;

const placesOf = (places: Places, fingerprint: string): readonly FilePlace[] =>
  [places[fingerprint] ?? []].flat();

/**
 * Makes the body of an app that has both.
 *
 * @example
 * startApp({ storedFiles: createLinkedFiles({ copies: createPrivateFolder(), openPlace, memory }) });
 */
export function createLinkedFiles({
  copies,
  openPlace,
  memory,
}: LinkedFilesOptions): StoredFilesPort {
  const places = createPlaces(memory);
  return {
    ...copies,
    keep: async (source) => {
      const { place } = source;
      if (place === undefined) return copies.keep(source);
      const known = findByPlace(await places.read(), place);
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
      return attempt<StoredFile>(async () => {
        await places.change((kept) => ({
          ...kept,
          [fingerprint]: [place, ...placesOf(kept, fingerprint)],
        }));
        return measured.value;
      });
    },
    open: async (fingerprint) => {
      const copy = await copies.open(fingerprint);
      if (!copy.ok || copy.value !== undefined) return copy;
      for (const place of placesOf(await places.read(), fingerprint)) {
        const file = await openPlace(place);
        if (file !== undefined) return { ok: true, value: { ...file, blob: undefined } };
      }
      return { ok: true, value: undefined };
    },
    remove: async (fingerprint) => {
      const removed = await copies.remove(fingerprint);
      if (!removed.ok) return removed;
      return attempt(() =>
        places.change((kept) =>
          Object.fromEntries(Object.entries(kept).filter(([known]) => known !== fingerprint)),
        ),
      );
    },
    list: async () => {
      const copied = await copies.list();
      if (!copied.ok) return copied;
      const kept = await places.read();
      const linked = Object.keys(kept).map((fingerprint) => ({
        fingerprint,
        bytes: placesOf(kept, fingerprint)[0]?.size ?? 0,
      }));
      return { ok: true, value: [...copied.value, ...linked] };
    },
  };
}

/** The fingerprint of what lies at this place, when it was read before and still has the same size. */
const findByPlace = (places: Places, { address, size }: FilePlace): string | undefined =>
  Object.keys(places).find((fingerprint) =>
    placesOf(places, fingerprint).some((known) => known.address === address && known.size === size),
  );

/** The places, read and changed as a whole. */
function createPlaces(memory: PlaceMemory) {
  // because only this file writes there
  const read = async (): Promise<Places> => JSON.parse((await memory.read()) ?? "{}") as Places;
  let last: Promise<unknown> = Promise.resolve();
  return {
    read,
    /** One change after the other: each writes all places, and two at once would lose one. */
    change: (next: (places: Places) => Places): Promise<void> => {
      const change = last.then(async () => memory.write(JSON.stringify(next(await read()))));
      last = change.catch(() => undefined); // whoever asked for it hears of it, and the next one goes on
      return change;
    },
  };
}
