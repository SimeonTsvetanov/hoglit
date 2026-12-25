// The kind that keeps what was earned. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import * as z from "zod/mini";
import { defineRecord, type RecordKind, refusalOf, type SchemasOf } from "../contracts/index.ts";

/** One earned reward. Its id is the code of the reward, of which this version of the app may not know every one. */
export interface EarnedReward {
  /** `false` until the reader has looked at the cabinet with it inside. */
  readonly isSeen: boolean;
}

/** The storage step that began the kind: the version of a kind is the number of its last step. */
const REWARDS_STEP = 22;

/**
 * The kind `reward`: a record for each that was earned. It is never taken away again, also when the reading that earned it is
 * deleted, so it does not say when that was: the day is in the fact `reward.earned`, which goes with the history.
 */
export const REWARD: RecordKind<EarnedReward> = defineRecord({
  name: "reward",
  version: REWARDS_STEP,
  fields: {
    isSeen: z.boolean(refusalOf("isSeen", "true or false")),
  } satisfies SchemasOf<EarnedReward>,
});
