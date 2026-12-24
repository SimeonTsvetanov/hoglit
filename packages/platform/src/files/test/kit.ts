// The kit of the files port: what every body promises, wherever its files come from. For tests only.
import type { FilesCheck } from "./bench.ts";
import { DROP_CHECKS } from "./drop-checks.ts";
import { PICK_CHECKS } from "./pick-checks.ts";

export type { FilesBench, HeldFile, HeldThing } from "./bench.ts";

/**
 * Everything a files body promises.
 *
 * @example
 * it.each(FILES_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const FILES_KIT: readonly FilesCheck[] = [...PICK_CHECKS, ...DROP_CHECKS];
