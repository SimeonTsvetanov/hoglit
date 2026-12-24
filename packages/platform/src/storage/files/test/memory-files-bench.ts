// The bench of the memory body, for the tests of that body and of the kit itself.
import { INTERNAL_ID } from "@app/core/contracts";
import { createMemoryDisk, createMemoryFiles, type MemoryDisk } from "../memory-files.ts";
import type { StoredFilesPort } from "../port.ts";
import { type Refusal, refusalError, type StoredFilesBench } from "./bench.ts";

/** Opens a body over a disk, like {@link createMemoryFiles}. */
export type OpenOverDisk = (options: { readonly disk: MemoryDisk }) => StoredFilesPort;

/**
 * Creates one empty disk in memory.
 *
 * @param open - The body on the bench: the memory body, or a deliberately broken one that shows what the kit finds.
 */
export function createMemoryFilesBench(open: OpenOverDisk = createMemoryFiles): StoredFilesBench {
  const disk = createMemoryDisk();
  return {
    open: () => open({ disk }),
    refuseSecondPieces: (how) => {
      disk.append = refusingAppend(disk, how);
    },
    leaveUnfinished: (beginning) => {
      disk.files.set(`${INTERNAL_ID}/unfinished/left-behind`, new Blob([beginning]));
      return Promise.resolve();
    },
    answerPersistence: (answer) => {
      disk.grantsPersistence = answer;
    },
    names: () => Promise.resolve([...disk.files.keys()]),
  };
}

function refusingAppend({ files, append }: MemoryDisk, how: Refusal): MemoryDisk["append"] {
  return (path, piece) => {
    if (files.get(path)?.size === 0) return append(path, piece);
    if (how === "fullWithoutError") return append(path, piece.subarray(0, 2));
    throw refusalError(how);
  };
}
