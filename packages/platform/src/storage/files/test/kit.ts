// The kit of the port for files: what every body promises, whatever keeps the bytes. For tests only.
import type { StoredFilesCheck } from "./bench.ts";
import { COPY_CHECKS } from "./copies.ts";
import { FAILURE_CHECKS } from "./failures.ts";
import { FOLDER_CHECKS } from "./folder.ts";

export type { StoredFilesBench } from "./bench.ts";

/**
 * Everything a body for files promises. Every check calls the body straight after opening it: a body that is not
 * ready yet has to wait by itself.
 *
 * @example
 * it.each(STORED_FILES_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const STORED_FILES_KIT: readonly StoredFilesCheck[] = [
  ...COPY_CHECKS,
  ...FAILURE_CHECKS,
  ...FOLDER_CHECKS,
];
