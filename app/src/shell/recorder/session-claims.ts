// Which open sessions belong to an open book of this window: another window that starts leaves them alone.
import type { Result } from "@app/core/contracts";
import { OPEN_SESSION } from "@app/core/sessions";
import type { Claim, StoragePort } from "@app/platform/storage";

/** The claims of one open book. */
export interface SessionClaims {
  /**
   * Claims an open session, once however often it is asked. Do it before the session is written, so that no other window
   * ever finds it free.
   */
  readonly take: (id: string) => Promise<Result<void>>;
  /** Lets go of everything, or of everything but one. */
  readonly releaseAllBut: (id: string | undefined) => Promise<void>;
}

/** Begins without a claim. */
export function createSessionClaims(storage: StoragePort): SessionClaims {
  const claims = new Map<string, Claim>();
  return {
    take: async (id) => {
      if (claims.has(id)) return { ok: true, value: undefined };
      const claimed = await storage.claim(OPEN_SESSION, id);
      if (!claimed.ok) return claimed;
      if (claimed.value === undefined) {
        throw new Error(
          `Another window has the new session "${id}" already. Make ids that are random.`,
        );
      }
      claims.set(id, claimed.value);
      return { ok: true, value: undefined };
    },
    releaseAllBut: async (id) => {
      for (const [other, { release }] of [...claims].filter(([claimedId]) => claimedId !== id)) {
        claims.delete(other);
        await release();
      }
    },
  };
}
