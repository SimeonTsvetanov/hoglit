// Reads the storage steps and their record from the disk.
import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseRecord, RECORD_FILE, type ReleaseRecord, type StepFiles } from "./release-record.ts";

const STEP_FILES = "packages/platform/src/storage/steps/[0-9][0-9][0-9]-*.{json,ts}";

/** Reads every file of a storage step in a repository, without its tests. */
export function readStepFiles(root: string): StepFiles {
  const paths = globSync(STEP_FILES, { cwd: root }).filter((path) => !path.endsWith(".test.ts"));
  return new Map(
    paths.sort().map((path) => [basename(path), readFileSync(join(root, path), "utf8")] as const),
  );
}

/** Reads the record of a repository. */
export function readReleaseRecord(root: string): ReleaseRecord {
  return parseRecord(readFileSync(join(root, RECORD_FILE), "utf8"));
}
