// The tools that make a body for files wrong in one place, for the other files of this folder.
// For the test of the kit only: a promise that no broken body fails would prove nothing.
import { type BookFile, INTERNAL_ID, type Result } from "@app/core/contracts";
import { createMemoryFiles, type MemoryDisk } from "../../memory-files.ts";
import type { StoredFile, StoredFilesPort } from "../../port.ts";
import type { OpenOverDisk } from "../memory-files-bench.ts";

/** What a call without an answer returns when it went well. */
export const DONE = { ok: true, value: undefined } as const;

/** One body that is wrong on purpose. */
export interface BrokenFilesBody {
  /** What it does wrong, read after "a body that". */
  readonly fault: string;
  readonly open: OpenOverDisk;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

/** Returns the calls that are wrong. The others work as before. */
type BreakFiles = (files: StoredFilesPort, disk: MemoryDisk) => Partial<StoredFilesPort>;

/** Breaks the memory body: what `breakIt` does not return works as before. */
export function brokenFiles(breakIt: BreakFiles): OpenOverDisk {
  return ({ disk }) => {
    const files = createMemoryFiles({ disk });
    return { ...files, ...breakIt(files, disk) };
  };
}

/** Breaks only the keeping. `keep` is the sound one. */
export function brokenKeep(
  keepWrongly: (
    keep: StoredFilesPort["keep"],
    source: BookFile,
    disk: MemoryDisk,
  ) => Promise<Result<StoredFile>>,
): OpenOverDisk {
  return brokenFiles(({ keep }, disk) => ({ keep: (source) => keepWrongly(keep, source, disk) }));
}

/** Returns where a whole file lies on the disk of the memory body. */
export const pathOf = (fingerprint: string): string => `${INTERNAL_ID}/files/${fingerprint}`;
