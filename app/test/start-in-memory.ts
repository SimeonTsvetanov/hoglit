// The whole app over a device in memory, without a screen. For tests only.
import { createWebMedia } from "@app/platform/media/web";
import { createWebVoice } from "@app/platform/voice/web";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryDisk, createMemoryFiles } from "@app/platform/storage/memory-files";
import { type StartedApp, startApp } from "../src/start-app.ts";

/** What lies on the device: the cells of `createMemoryStorage` and the disk of `createMemoryFiles`. */
interface MemoryDevice {
  readonly cells: Map<string, string>;
  /** An empty one by default. */
  readonly disk?: ReturnType<typeof createMemoryDisk>;
}

/** Starts the app that ships, with every module it has. Nobody picks a file there, and its window is that of a phone. */
export function startInMemory({
  cells,
  disk = createMemoryDisk(),
}: MemoryDevice): Promise<StartedApp> {
  return startApp({
    keys: { listen: () => () => undefined },
    storage: createMemoryStorage({ cells }),
    storedFiles: createMemoryFiles({ disk }),
    files: {
      pick: () => Promise.resolve([]),
      receiveWith: () => () => undefined,
      handOver: () => undefined,
      save: () => Promise.resolve({ ok: true, value: true }),
    },
    media: createWebMedia(),
    voice: createWebVoice(),
    window: {
      current: () => ({ width: 390, height: 844, hinge: undefined, posture: "flat" }),
      subscribe: () => () => undefined,
    },
  });
}
