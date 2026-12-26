// The kit of the storage, its three ports: what every body promises, whatever keeps its records. For tests only.
import type { KitCheck } from "@app/core/contracts";
import type { StorageBench } from "./bench.ts";
import { BUG_CHECKS } from "./bugs.ts";
import { CARRY_CHECKS } from "./carries.ts";
import { CLAIM_CHECKS } from "./claims.ts";
import { DEVICE_CHECKS } from "./device.ts";
import { ERASURE_CHECKS } from "./erasures.ts";
import { FACT_CHECKS } from "./facts.ts";
import { RECORD_CHECKS } from "./records.ts";
import { TURN_CHECKS } from "./turns.ts";
import { UNREAD_CHECKS } from "./unread.ts";
import { VERSION_CHECKS } from "./versions.ts";

export type { StorageBench } from "./bench.ts";
export { STORED_FILES_KIT } from "../files/test/kit.ts";
export type { StoredFilesBench } from "../files/test/kit.ts";

/**
 * Everything a storage body promises.
 *
 * Every check calls the storage straight after opening it: a body that is not ready yet has to wait by itself.
 *
 * @example
 * it.each(STORAGE_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const STORAGE_KIT: readonly KitCheck<StorageBench>[] = [
  ...RECORD_CHECKS,
  ...FACT_CHECKS,
  ...TURN_CHECKS,
  ...CLAIM_CHECKS,
  ...ERASURE_CHECKS,
  ...CARRY_CHECKS,
  ...VERSION_CHECKS,
  ...UNREAD_CHECKS,
  ...BUG_CHECKS,
  ...DEVICE_CHECKS,
];
