// The notes over a device in memory: the store as every screen gets it, the events it sends, and the file it would save.
import { defineModule, type EventPayload, type ModuleContext } from "@app/core/contracts";
import { filesPort, type OutgoingFile, platformFiles } from "@app/platform/files";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { startRegistry } from "../../../shell/registry/index.ts";
import { featureNotes } from "../module.ts";

/** What a test sees of the app. */
export interface MadeUpApp {
  readonly context: ModuleContext;
  readonly storage: StoragePort;
  /** The changes that were told, as "added n1". */
  readonly told: readonly string[];
  readonly saved: readonly OutgoingFile[];
}

/**
 * Starts it.
 *
 * @param disturb - Changes what the module finds of the storage, such as a method that refuses.
 */
export function startApp(disturb: Partial<StoragePort> = {}): MadeUpApp {
  const storage = createMemoryStorage();
  const saved: OutgoingFile[] = [];
  const told: string[] = [];
  const needs = ["platform.files", "platform.storage"] as const;
  const context = startRegistry({
    modules: [platformFiles, platformStorage, defineModule({ ...featureNotes, needs })],
    bodies: [
      storagePort.bind({ ...storage, ...disturb }),
      filesPort.bind({
        pick: () => Promise.resolve([]),
        receiveWith: () => () => undefined,
        handOver: () => undefined,
        save: (file) => {
          saved.push(file);
          return Promise.resolve({ ok: true, value: true });
        },
      }),
    ],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf(featureNotes.id);
  const send: ModuleContext["send"] = (name, payload) => {
    if (name !== "note.changed") return;
    const { change, noteId } = payload as EventPayload<"note.changed">; // because of the line above
    told.push(`${change} ${noteId}`);
  };
  return { context: { ...context, send }, storage, told, saved };
}
