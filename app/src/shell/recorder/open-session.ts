// The stored side of an open book: its open session is written over again and again, and becomes a session in the end.
import type { ModuleContext, Result } from "@app/core/contracts";
import { OPEN_SESSION, SESSION, type SessionRecord } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { sendEnded } from "./ended-session.ts";
import { createSessionClaims } from "./session-claims.ts";

/** What there is to store of a session. */
interface SessionParts {
  /** The parts that are over, the oldest first. More than one only after a midnight. */
  readonly ended: readonly SessionRecord[];
  /** The part that goes on, or `undefined` when the book is closed. */
  readonly goesOn: SessionRecord | undefined;
}

/** Stores the open session of one open book. */
export interface OpenSessionStore {
  /**
   * Stores what has ended, sends `session.ended` for it, and saves what goes on: all in one step of the storage.
   *
   * After a failure nothing has changed, so the same parts may be given again.
   *
   * @returns `"gone"` when the history was deleted meanwhile. Nothing is stored then, and the next call begins a new record.
   */
  readonly store: (parts: SessionParts) => Promise<Result<"done" | "gone">>;
}

/** Makes the store of one open book. Its calls may not overlap. */
export function createOpenSessionStore(context: ModuleContext): OpenSessionStore {
  const storage = context.bodyOf(storagePort);
  /** The id of the record that is stored now. */
  let storedId: string | undefined;
  const claims = createSessionClaims(storage);

  /**
   * Writes the first form of a record. From then on it is only turned, because another window may delete it.
   *
   * @returns The id under which it is stored now.
   */
  async function begin({ id, fields }: SessionRecord): Promise<Result<string>> {
    const claimed = await claims.take(id);
    if (!claimed.ok) return claimed;
    const written = await storage.change(OPEN_SESSION, id, () => fields);
    if (!written.ok) return written;
    storedId = id;
    return { ok: true, value: id };
  }

  async function storeParts({ ended, goesOn }: SessionParts): Promise<Result<"done" | "gone">> {
    const first = ended[0] ?? goesOn;
    if (first === undefined) {
      throw new Error(
        "A session has at least one part. Give the parts that have ended, the one that goes on, or both.",
      );
    }
    let id = storedId;
    if (id === undefined) {
      const begun = await begin(first);
      if (!begun.ok) return begun;
      if (first === goesOn) return { ok: true, value: "done" };
      id = begun.value;
    }
    if (goesOn !== undefined) {
      const claimed = await claims.take(goesOn.id);
      if (!claimed.ok) return claimed;
    }
    const into = { factKind: SESSION, facts: ended, record: goesOn };
    const turned = await storage.turnInto(OPEN_SESSION, id, into);
    if (!turned.ok) return turned;
    storedId = turned.value === "done" ? goesOn?.id : undefined;
    if (turned.value === "done") for (const session of ended) sendEnded(context, session);
    return turned;
  }

  return {
    store: async (parts) => {
      try {
        return await storeParts(parts);
      } finally {
        // A closed book needs none, also when it could not be stored: the next start then finds its record free.
        await claims.releaseAllBut(parts.goesOn === undefined ? undefined : storedId);
      }
    },
  };
}
