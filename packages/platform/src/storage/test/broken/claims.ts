// Bodies that are wrong about claims.
import { INTERNAL_ID } from "@app/core/contracts";
import type { Claim } from "../../port.ts";
import { type BrokenBody, brokenDevice, brokenStorage } from "./break.ts";

const ONE_AT_A_TIME = "gives a record to one at a time, and again once it is free";
const ONE_RECORD = "claims one record and no other, and keeps nobody from reading or writing it";

const FREE: Claim = { release: () => Promise.resolve() };

/** Each breaks a promise of `test/claims.ts`. */
export const WRONG_ABOUT_CLAIMS: readonly BrokenBody[] = [
  {
    fault: "gives a record to everybody who asks",
    open: brokenDevice(() => ({ claim: () => Promise.resolve(FREE) })),
    breaks: [ONE_AT_A_TIME],
  },
  {
    fault: "never lets go of a record",
    open: brokenDevice((device) => ({
      claim: async (name) => (await device.claim(name)) && FREE,
    })),
    breaks: [ONE_AT_A_TIME],
  },
  {
    fault: "claims all records with one name",
    // The name begins as every name of ours has to, so that only the promise about claims is broken.
    open: brokenDevice((device) => ({ claim: () => device.claim(INTERNAL_ID) })),
    breaks: [ONE_RECORD],
  },
  {
    fault: "lets a claim stop a write",
    open: brokenStorage((storage) => ({
      change: async (kind, id, next) => {
        const claim = await storage.claim(kind, id);
        if (claim.ok && claim.value === undefined) {
          return { ok: false, error: { code: "STORAGE_BLOCKED" } };
        }
        try {
          return await storage.change(kind, id, next);
        } finally {
          if (claim.ok) await claim.value?.release();
        }
      },
    })),
    breaks: ["counts all of 100 changes made by two open bodies at once", ONE_RECORD],
  },
];
