// The backup is packed while the sheet is open, so that one tap saves it: a browser lets a file out only right after a tap, and
// a large library takes longer than that.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { PackedBackup } from "@app/engines/backup";
import { useEffect, useState } from "react";
import { type FilesToChoose, findFiles, packFiles } from "./save-backup.ts";

/** Whether the files of the books and the dictionaries go along. */
export type Contents = "small" | "all";

/** How far the file is. */
export type Packing =
  | { readonly state: "packing"; readonly part: number | undefined }
  | { readonly state: "ready"; readonly backup: PackedBackup }
  | { readonly state: "failed"; readonly failure: Failure };

const BEGINNING: Packing = { state: "packing", part: undefined };

/** Finds what there is to choose from. */
export function useFiles(context: ModuleContext): FilesToChoose | Failure | undefined {
  const [files, setFiles] = useState<FilesToChoose | Failure>();
  useEffect(() => {
    let isHere = true;
    void findFiles(context).then((found) => {
      if (isHere) setFiles(found.ok ? found.value : found.error);
    });
    return () => {
      isHere = false;
    };
  }, [context]);
  return files;
}

/** Packs what was chosen, and begins anew when something else is chosen. */
export function usePack(
  context: ModuleContext,
  files: FilesToChoose | undefined,
  contents: Contents,
): Packing {
  const [packing, setPacking] = useState<{ readonly of: Contents; readonly how: Packing }>();
  useEffect(() => {
    if (files === undefined) return undefined;
    const stop = new AbortController();
    const show = (how: Packing): void => {
      if (!stop.signal.aborted) setPacking({ of: contents, how });
    };
    const names = [...files.small, ...(contents === "all" ? files.large.names : [])];
    const followed = {
      signal: stop.signal,
      onProgress: (done: number, all: number) => {
        show({ state: "packing", part: done / all });
      },
    };
    void packFiles(context, names, followed).then((packed) => {
      if (!packed.ok) show({ state: "failed", failure: packed.error });
      else if (packed.value) show({ state: "ready", backup: packed.value });
    });
    return () => {
      stop.abort();
    };
  }, [context, files, contents]);
  // What was packed for the other choice may not be saved for this one.
  return packing?.of === contents ? packing.how : BEGINNING;
}
