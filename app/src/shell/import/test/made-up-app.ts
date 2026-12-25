// An app in memory that can take books. For tests only.
import type { ModuleContext, PlainErrorCode } from "@app/core/contracts";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { filesPort, platformFiles } from "@app/platform/files";
import {
  platformStorage,
  storagePort,
  type StoragePort,
  storedFilesPort,
  type StoredFilesPort,
} from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import {
  createMemoryDisk,
  createMemoryFiles,
  type MemoryDisk,
} from "@app/platform/storage/memory-files";
import { shellEvents } from "../../events/index.ts";
import { type Registry, shellRegistry, startRegistry } from "../../registry/index.ts";
import { ARRIVAL, PERSISTENCE_REQUEST, shellImport } from "../index.ts";
import { createTaleEngine, songEngine } from "./made-up-tales.ts";

/**
 * Stands before the calls of an import, and may fail one or never answer it. They are "change <kind>", "remove <kind>",
 * "list <kind>", "keep" for the bytes of a file, "remove bytes" and "ask to persist".
 */
export type Watch = <Answer>(call: string, run: () => Promise<Answer>) => Promise<Answer>;

/** The device. It stays when the app is closed, so a second app can start on it. */
export interface Device {
  readonly cells: Map<string, string>;
  readonly disk: MemoryDisk;
}

/** An app that has started, and what it left behind. */
export interface MadeUpApp {
  readonly registry: Registry;
  /** The context of `shell.import`. */
  readonly context: ModuleContext;
  /** Every call that writes, in order, and "send <event>" among them. */
  readonly calls: readonly string[];
  /** How many books were closed again. */
  readonly countClosed: () => number;
  /** Reads what the device holds now. */
  readonly look: () => Promise<Held>;
}

/** What a device holds. */
export type Held = Awaited<ReturnType<typeof lookAt>>;

/** Makes a device that holds nothing and promises nothing. */
export function createDevice(): Device {
  return { cells: new Map(), disk: createMemoryDisk() };
}

/**
 * Ends every app on a device in the middle of whatever it does, and returns the device as the next start finds it: what was
 * written is there, and no window holds anything any more.
 */
export function endAppsOn({ cells, disk }: Device): Device {
  const next = createDevice();
  for (const [key, text] of cells) next.cells.set(key, text);
  for (const [path, file] of disk.files) next.disk.files.set(path, file);
  next.disk.isPersistent = disk.isPersistent;
  return next;
}

/** Fails the call that writes with this number, counted from 0, as a full disk does. */
export function failAt(failing: number, code: PlainErrorCode = "STORAGE_FULL"): Watch {
  let count = 0;
  return (call, run) => {
    if (call.startsWith("list ")) return run();
    const isFailing = count === failing;
    count += 1;
    // because every call of both ports that can fail answers with a `Result`
    if (isFailing) return Promise.resolve({ ok: false, error: { code } }) as never;
    return run();
  };
}

/** Lets this many calls that write pass and answers none after them, as if the app had ended there. */
export function endAfter(passing: number): Watch {
  let count = 0;
  return (call, run) => {
    if (call.startsWith("list ")) return run();
    count += 1;
    return count <= passing ? run() : new Promise(() => undefined);
  };
}

/** Starts an app on a device. */
export function startOn(device: Device, watch: Watch = (_call, run) => run()): MadeUpApp {
  const calls: string[] = [];
  let closed = 0;
  const watchCall: Watch = (call, run) => {
    if (!call.startsWith("list ")) calls.push(call);
    return watch(call, run);
  };
  const { storage, files } = watchPorts(device, watchCall);
  const registry = startRegistry({
    modules: [
      platformFiles,
      platformStorage,
      shellEvents,
      shellRegistry,
      shellImport,
      createTaleEngine(() => (closed += 1)),
      songEngine,
    ],
    bodies: [
      // No test picks or drops anything: each hands its files over itself.
      filesPort.bind({
        pick: () => Promise.resolve([]),
        receiveWith: () => () => undefined,
        handOver: () => undefined,
        save: () => Promise.resolve({ ok: true, value: true }),
      }),
      storagePort.bind(storage),
      storedFilesPort.bind(files),
    ],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
  });
  const context = registry.contextOf("shell.import");
  return {
    registry,
    context: {
      ...context,
      send: (name, payload) => {
        calls.push(`send ${name}`);
        context.send(name, payload);
      },
    },
    calls,
    countClosed: () => closed,
    look: () => lookAt(device),
  };
}

function watchPorts(
  { cells, disk }: Device,
  watch: Watch,
): { readonly storage: StoragePort; readonly files: StoredFilesPort } {
  const storage = createMemoryStorage({ cells });
  const files = createMemoryFiles({ disk });
  return {
    storage: {
      ...storage,
      list: (kind) => watch(`list ${kind.name}`, () => storage.list(kind)),
      change: (kind, id, next) =>
        watch(`change ${kind.name}`, () => storage.change(kind, id, next)),
      remove: (kind, id) => watch(`remove ${kind.name}`, () => storage.remove(kind, id)),
    },
    files: {
      ...files,
      keep: (source) => watch("keep", () => files.keep(source)),
      remove: (fingerprint) => watch("remove bytes", () => files.remove(fingerprint)),
      askToPersist: () => watch("ask to persist", files.askToPersist),
    },
  };
}

/** Reads a device past everything that watches. */
async function lookAt({ cells, disk }: Device) {
  const storage = createMemoryStorage({ cells });
  const listed = async <Fields>(kind: Parameters<typeof storage.list<Fields>>[0]) => {
    const list = await storage.list(kind);
    if (!list.ok || list.value.unread.length > 0) {
      throw new Error(`A record of the kind "${kind.name}" cannot be read. See what wrote it.`);
    }
    return list.value.records;
  };
  const files = await createMemoryFiles({ disk }).list();
  return {
    books: await listed(BOOK),
    editions: await listed(EDITION),
    files: await listed(FILE),
    arrivals: await listed(ARRIVAL),
    requests: await listed(PERSISTENCE_REQUEST),
    /** The fingerprints of all whole files. */
    bytes: files.ok ? files.value.map(({ fingerprint }) => fingerprint) : [],
  };
}
