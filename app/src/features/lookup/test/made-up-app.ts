// The dictionaries and the saved words over a device in memory, and a small dictionary as a reader could give it.
import { defineModule, type ModuleContext } from "@app/core/contracts";
import { filesPort, type GivenFile, platformFiles } from "@app/platform/files";
import {
  fileOfBlob,
  platformStorage,
  type StoragePort,
  storagePort,
  storedFilesPort,
} from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryDisk, createMemoryFiles } from "@app/platform/storage/memory-files";
import { type DictionaryWord, makeStarDict } from "@app/samples";
import { shellEvents } from "../../../shell/events/index.ts";
import { shellImport } from "../../../shell/import/index.ts";
import { shellRegistry, startRegistry } from "../../../shell/registry/index.ts";
import { featureLookup } from "../module.ts";

/** What a test sees of the app. */
export interface MadeUpApp {
  readonly context: ModuleContext;
  /** How many files the device holds. */
  readonly fileCount: () => number;
}

/**
 * Starts it.
 *
 * @param disturb - Changes what the module finds of the storage, such as a method that refuses.
 */
export function startApp(disturb: Partial<StoragePort> = {}): MadeUpApp {
  const disk = createMemoryDisk();
  const needs = ["platform.files", "platform.storage", "shell.import"] as const;
  const modules = [platformFiles, platformStorage, shellEvents, shellImport, shellRegistry];
  const context = startRegistry({
    modules: [...modules, defineModule({ ...featureLookup, needs })],
    bodies: [
      storagePort.bind({ ...createMemoryStorage(), ...disturb }),
      storedFilesPort.bind(createMemoryFiles({ disk })),
      filesPort.bind({
        pick: () => Promise.resolve([]),
        receiveWith: () => () => undefined,
        handOver: () => undefined,
        save: () => Promise.resolve({ ok: true, value: true }),
      }),
    ],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf(featureLookup.id);
  return { context, fileCount: () => disk.files.size };
}

/** Returns the files of a dictionary with these words. */
export const dictionaryOf = (
  name: string,
  words: readonly DictionaryWord[],
): readonly GivenFile[] =>
  Array.from(makeStarDict(words, { name, types: "m" }), ([ending, bytes]) => ({
    ...fileOfBlob(new Blob([bytes])),
    name: `${name}${ending}`,
  }));
