// The saved copies of all storage steps, as a device would hold them. For tests only.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { INTERNAL_ID } from "@app/core/contracts";
import { isObject } from "../../scripts/shared/json.ts";

const COPIES = "packages/platform/src/storage/steps/*.json";

/** One saved copy: what an app of its step has written. */
export interface SavedCopyFile {
  readonly path: string;
  /** Full key → JSON text, as the memory storage takes them. */
  readonly cells: ReadonlyMap<string, string>;
}

/** Returns the beginning of the key of every record of a kind, as `keyPrefixOf` of the storage writes it. */
export function prefixOf(kindName: string): string {
  return `${INTERNAL_ID}:${kindName}:`;
}

/** Returns the cells of a device that holds a saved copy: `<INTERNAL_ID>:<kind>:<id>` → JSON text. */
function cellsOf(copy: unknown): ReadonlyMap<string, string> {
  const lists = Object.entries(isObject(copy) ? copy : {});
  return new Map(
    lists.flatMap(([kindName, records]) =>
      (Array.isArray(records) ? records : [])
        .filter(isObject)
        .map(
          (record) => [prefixOf(kindName) + String(record["id"]), JSON.stringify(record)] as const,
        ),
    ),
  );
}

/** Reads the saved copies of a repository, the oldest first. */
export function readSavedCopies(root: string): readonly SavedCopyFile[] {
  return globSync(COPIES, { cwd: root })
    .sort()
    .map((path) => ({ path, cells: cellsOf(JSON.parse(readFileSync(join(root, path), "utf8"))) }));
}
