// The key to the profile that this device keeps while somebody is signed in.
import type { Result } from "@app/core/contracts";
import { BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID } from "@app/core/sync";
import type { StoragePort } from "../storage/index.ts";
import { NEWEST_STEP } from "./catch-up.ts";
import { SIGNED_IN, SIGNED_IN_ID } from "./records.ts";

/** Keeps the key and gives it back. */
export interface KeptSession {
  /** Fails with `SIGN_IN_ENDED` when nobody is signed in. */
  readonly read: () => Promise<Result<string>>;
  readonly keep: (session: string) => Promise<Result<void>>;
  /** Also forgets whether the list of books may go along. */
  readonly forget: () => Promise<Result<void>>;
  /** Hands an outcome on. When the server no longer knows this device, the key goes first: it opens nothing any more. */
  readonly afterwards: <Value>(outcome: Result<Value>) => Promise<Result<Value>>;
}

/** Opens the place where it is kept. */
export function openKeptSession(storage: StoragePort): KeptSession {
  const forget: KeptSession["forget"] = async () => {
    const forgotten = await storage.remove(SIGNED_IN, SIGNED_IN_ID);
    // The consent belongs to the profile that is left, which keeps it. Whoever signs in here next has not given it.
    return forgotten.ok ? storage.remove(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID) : forgotten;
  };
  return {
    read: async () => {
      const kept = await storage.read(SIGNED_IN, SIGNED_IN_ID);
      if (!kept.ok) return kept;
      return kept.value === undefined
        ? { ok: false, error: { code: "SIGN_IN_ENDED" } }
        : { ok: true, value: kept.value.session };
    },
    keep: (session) => {
      const fields = { session, since: 0, marks: {}, step: NEWEST_STEP };
      return storage.change(SIGNED_IN, SIGNED_IN_ID, () => fields);
    },
    forget,
    afterwards: async (outcome) => {
      if (!outcome.ok && outcome.error.code === "SIGN_IN_ENDED") await forget();
      return outcome;
    },
  };
}
