// The running session of one open book: counts what is told, and stores one state after the other.
import type { Locator, ModuleContext, SessionMode } from "@app/core/contracts";
import {
  continueSession,
  endSession,
  type Moment,
  type RunningSession,
  type Seen,
  type SessionRecord,
  startAnew,
  startSession,
  toRecord,
} from "@app/core/sessions";
import { noteEnding } from "./ending-sessions.ts";
import { createOpenSessionStore } from "./open-session.ts";
import { toolsOf } from "./tools.ts";

/** Which edition was opened, and where. */
export interface OpenedAt {
  readonly editionId: string;
  readonly from: Locator;
  /** `"read"` when left out. */
  readonly mode?: Extract<SessionMode, "read" | "listen" | "readaloud">;
}

/** The session of one open book. */
export interface SessionKeeper {
  /** Counts the time up to now, and then what was seen. */
  readonly see: (seen: Seen) => void;
  /** Counts the time up to now, and returns how much of it was active on the page that is open. */
  readonly msOnPage: () => number;
  /** Stores the session as it is once the stores before are done. Never rejects: a refusal is told to the reader. */
  readonly save: () => Promise<void>;
  /** Ends the session now and stores it for good. Asked again after a refusal, it stores the same. Never rejects. */
  readonly end: () => Promise<void>;
}

/** Makes the function that runs one store after the other: each has to know what the one before has left. */
function createStoreQueue(): (store: () => Promise<void>) => Promise<void> {
  let lastStore = Promise.resolve();
  return (store) => {
    lastStore = lastStore.then(store).catch((cause: unknown) => {
      console.error(
        "A session was not stored. The next save tries again. The cause follows: a refusal of the storage is told to the " +
          "reader, so this is a mistake of ours.",
        cause,
      );
    });
    return lastStore;
  };
}

/** Begins a session. It is stored with the first `save`. */
export function keepSession(context: ModuleContext, openedAt: OpenedAt): SessionKeeper {
  const { now: lookAtClock, makeId, appVersion, tellReader } = toolsOf(context);
  const openSession = createOpenSessionStore(context);
  /** When the book was closed. The session ends at that moment, however long the storage is still busy. */
  let closedAt: Moment | undefined;
  const now = (): Moment => closedAt ?? lookAtClock();
  /** `undefined` when there is nothing left to store. */
  let running: RunningSession | undefined = startSession(
    { id: makeId(), appVersion, ...openedAt },
    now(),
  );
  /** What midnight has ended and the storage has not taken yet. */
  let ended: readonly SessionRecord[] = [];
  const afterOthers = createStoreQueue();

  function see(seen: Seen): void {
    if (running === undefined) return;
    const progress = continueSession(running, { seen, now: now(), makeId });
    running = progress.running;
    ended = [...ended, ...progress.ended];
  }

  async function saveNow(): Promise<void> {
    see({ kind: "check" });
    if (running === undefined) return;
    const given = ended;
    const stored = await openSession.store({ ended: given, goesOn: toRecord(running) });
    if (!stored.ok) tellReader(stored.error);
    else if (stored.value === "gone") await beginAnew(running);
    // Midnight can have come while the storage was busy, and that part is still to be stored.
    else ended = ended.slice(given.length);
  }

  /**
   * The history was deleted meanwhile, here or in another window. Nothing of it may come back, but who still reads has a new
   * session.
   */
  async function beginAnew(deleted: RunningSession): Promise<void> {
    ended = [];
    running = closedAt === undefined ? startAnew(deleted, makeId(), now()) : undefined;
    await saveNow();
  }

  async function endNow(): Promise<void> {
    if (running === undefined) return;
    const parts = [...ended, ...endSession(running, { now: now(), makeId })];
    const stored = await openSession.store({ ended: parts, goesOn: undefined });
    if (stored.ok) running = undefined;
    else tellReader(stored.error);
  }

  function msOnPage(): number {
    see({ kind: "check" });
    return running?.onPageMs ?? 0;
  }

  return {
    see,
    msOnPage,
    save: () => afterOthers(saveNow),
    end: () => {
      closedAt ??= lookAtClock();
      const end = afterOthers(endNow);
      noteEnding(end);
      return end;
    },
  };
}
