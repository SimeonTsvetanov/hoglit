// Takes one module out of a copy of the repository and finds out whether the rest still works.
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ModuleId } from "@app/core/contracts";
import { copyRepository, type RepositoryCopy } from "../shared/repository-copy.ts";
import { readTexts } from "../structure/files-on-disk.ts";
import { type FailedCheck, runChecks } from "./checks.ts";
import { planRemoval, type Removal } from "./plan-removal.ts";

/** How the repository did without a module. */
export interface Attempt {
  readonly removal: Removal;
  /** The first check that failed; missing when all passed. */
  readonly failed: FailedCheck | undefined;
  readonly seconds: number;
}

/**
 * Removes a module from a new copy, runs the checks there and deletes the copy. The repository itself is not touched.
 *
 * @param makeCopy - Makes the copy; a test hands over a small folder instead.
 */
export function tryWithout(id: ModuleId, makeCopy: () => RepositoryCopy = copyRepository): Attempt {
  const start = performance.now();
  const copy = makeCopy();
  try {
    const removal = planRemoval(id, readTexts(copy.folder));
    remove(removal, copy.folder);
    const failed = runChecks(copy);
    return { removal, failed, seconds: Math.round((performance.now() - start) / 1000) };
  } finally {
    copy.remove();
  }
}

function remove({ deleted, changed }: Removal, folder: string): void {
  for (const path of deleted) rmSync(join(folder, path), { recursive: true });
  for (const { path, text } of changed) writeFileSync(join(folder, path), text);
}
