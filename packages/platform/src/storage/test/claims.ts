// What a body promises about claims: of all open bodies one at a time has a record. That a window which is gone holds
// nothing needs a second window: tests/e2e/pages/storage/claims.spec.ts.
import { assertEqual, valueOf } from "@app/core/contracts/kit";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { FIRST_STEP, PLACE_COUNT, PLACE_V1 } from "./fixtures.ts";

/** Taking a record and letting go of it. */
export const CLAIM_CHECKS: readonly StorageCheck[] = [
  storageCheck("gives a record to one at a time, and again once it is free", async ({ open }) => {
    const [first, second] = [open(FIRST_STEP), open(FIRST_STEP)];
    const claim = valueOf(await first.claim(PLACE_V1, "a"));
    assertEqual(claim === undefined, false, "Whether the first one got it");
    assertEqual(valueOf(await second.claim(PLACE_V1, "a")), undefined, "The claim of another");
    assertEqual(valueOf(await first.claim(PLACE_V1, "a")), undefined, "Its own second claim");
    await claim?.release();
    const next = valueOf(await second.claim(PLACE_V1, "a"));
    assertEqual(next === undefined, false, "Whether another got it once it was free");
    // because a second release may not take the record from whoever has it now
    await claim?.release();
    assertEqual(valueOf(await first.claim(PLACE_V1, "a")), undefined, "The claim while it is held");
  }),
  storageCheck(
    "claims one record and no other, and keeps nobody from reading or writing it",
    async ({ open }) => {
      const [holder, other] = [open(FIRST_STEP), open(FIRST_STEP)];
      valueOf(await holder.claim(PLACE_V1, "a"));
      for (const free of [other.claim(PLACE_V1, "ab"), other.claim(PLACE_COUNT, "a")]) {
        assertEqual(valueOf(await free) === undefined, false, "Whether another record is free");
      }
      assertEqual(valueOf(await other.read(PLACE_V1, "a")), undefined, "The record that is held");
      valueOf(await other.change(PLACE_V1, "a", () => ({ chapter: 1 })));
      assertEqual(valueOf(await holder.read(PLACE_V1, "a"))?.chapter, 1, "The place");
    },
  ),
];
