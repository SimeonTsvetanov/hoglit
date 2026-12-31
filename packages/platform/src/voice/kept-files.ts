// The files of our own voices: fetched once from our server, compared with their fingerprints, and kept in a store of the browser.
// They are no files of the reader: no record names them, no backup has them, and they can be fetched again at any time.
import { INTERNAL_ID, type Result } from "@app/core/contracts";
import type { FileQuestion } from "../net/index.ts";
import type { VoicesOnTheirWay } from "./port.ts";
import { addressOfFile, type KeptFiles, type VoiceFile } from "./voice-file.ts";

/** The service worker clears only stores whose names begin in another way. */
const STORE = `${INTERNAL_ID}-voices`;

/** With what they are kept. */
export interface FileTools {
  /** The folder on the server, with a slash at its end. */
  readonly folder: string;
  /** Brings a file, as the port of the net does. */
  readonly bringFile: (question: FileQuestion) => Promise<Result<Blob | undefined>>;
  readonly stores?: CacheStorage | undefined;
}

/** A browser gives a page without https no stores. */
const findStores = (): CacheStorage | undefined => ("caches" in globalThis ? caches : undefined);

/** Returns what keeps these files. */
export function keepFiles<Name extends string>(
  files: readonly VoiceFile<Name>[],
  { folder, bringFile, stores = findStores() }: FileTools,
): KeptFiles<Name> {
  const bytes = files.reduce((sum, file) => sum + file.bytes, 0);
  const addressOf = (file: VoiceFile): string => folder + addressOfFile(file);

  /** Lists those that are here. */
  const findKept = async (): Promise<ReadonlySet<string>> => {
    if (stores === undefined || !(await stores.has(STORE))) return new Set(); // asked first, because to open one is to make it
    const store = await stores.open(STORE);
    return new Set((await store.keys()).map(({ url }) => url));
  };
  /** The address as the store names it. */
  const whole = (file: VoiceFile): string => new URL(addressOf(file), location.href).href;
  const areHere = async (): Promise<boolean> => {
    const kept = await findKept();
    return files.every((file) => kept.has(whole(file)));
  };

  return {
    bytes,
    areHere,
    bring: async (way) => {
      if (stores === undefined) return NOT_KEPT;
      try {
        const store = await stores.open(STORE);
        await dropOthers(store, new Set(files.map(whole)));
        const kept = await findKept();
        const missing = files.filter((file) => !kept.has(whole(file)));
        return await bringMissing(missing, { ...way, store, bytes, addressOf, bringFile });
      } catch (cause) {
        return { ok: false, error: { ...NOT_KEPT.error, cause } };
      }
    },
    open: async () => {
      if (stores === undefined || !(await areHere())) return undefined;
      const store = await stores.open(STORE);
      const opened = await Promise.all(
        files.map(async (file) => [file.name, await (await store.match(addressOf(file)))?.blob()]),
      );
      return Object.fromEntries(opened) as Record<Name, Blob>;
    },
    remove: async () => {
      await stores?.delete(STORE);
    },
  };
}

/** What the fetching needs beside the files. */
interface Fetching extends VoicesOnTheirWay, Pick<FileTools, "bringFile"> {
  readonly store: Cache;
  /** The size of all files, also of those that are here. */
  readonly bytes: number;
  readonly addressOf: (file: VoiceFile) => string;
}

/** Fetches one after the other. What has come whole stays, so that the next try goes on behind it. */
async function bringMissing(
  missing: readonly VoiceFile[],
  { store, bytes, addressOf, bringFile, onProgress, signal }: Fetching,
): Promise<Result<boolean>> {
  let done = bytes - missing.reduce((sum, file) => sum + file.bytes, 0);
  for (const file of missing) {
    const before = done;
    const address = addressOf(file);
    const brought = await bringFile({
      address,
      maxSize: file.bytes,
      onProgress: (loaded) => {
        onProgress((before + loaded) / bytes);
      },
      signal,
    });
    if (!brought.ok) return brought;
    if (brought.value === undefined) return { ok: true, value: false };
    if ((await fingerprintOf(brought.value)) !== file.fingerprint) return CHANGED;
    await store.put(address, new Response(brought.value));
    done += file.bytes;
  }
  return { ok: true, value: true };
}

/** The device has no room, or gives a page no store. */
const NOT_KEPT = { ok: false, error: { code: "VOICES_NOT_KEPT" } } as const;
/** What came is not what we have published. The next try fetches it again. */
const CHANGED = { ok: false, error: { code: "VOICES_CHANGED" } } as const;

/** Drops the files of an earlier version. */
async function dropOthers(store: Cache, wanted: ReadonlySet<string>): Promise<void> {
  const others = (await store.keys()).filter(({ url }) => !wanted.has(url));
  await Promise.all(others.map((request) => store.delete(request)));
}

async function fingerprintOf(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
