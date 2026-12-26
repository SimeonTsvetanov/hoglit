// What a killed app has left open: each session is closed as it was last saved.
import type { ModuleContext, Result } from "@app/core/contracts";
import { OPEN_SESSION, SESSION } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { sendEnded } from "./ended-session.ts";
import { waitForEnding } from "./ending-sessions.ts";
import { toolsOf } from "./tools.ts";

/** Closes every open session that no window reads in any more. What the storage refuses is told, and waits for the next start. */
export async function closeLeftSessions(context: ModuleContext): Promise<void> {
  const found = await context.bodyOf(storagePort).list(OPEN_SESSION);
  if (!found.ok) {
    toolsOf(context).tellReader(found.error);
    return;
  }
  const { records, unread } = found.value;
  for (const { id } of [...records, ...unread]) await closeIfLeft(context, id);
}

/**
 * Tells whether somebody reads in one of these editions, in this window or in another one. What a killed app has left open of
 * them is closed first: nobody reads in it any more. For who wants to take the book away.
 *
 * @param context - The context of `shell.recorder`.
 */
export async function isBeingRead(
  context: ModuleContext,
  editionIds: ReadonlySet<string>,
): Promise<Result<boolean>> {
  await waitForEnding(); // or a book that was closed a moment ago would still count as open
  const found = await context.bodyOf(storagePort).list(OPEN_SESSION);
  if (!found.ok) return found;
  let isRead = false;
  for (const { id, editionId } of found.value.records) {
    if (editionIds.has(editionId) && !(await closeIfLeft(context, id))) isRead = true;
  }
  return { ok: true, value: isRead };
}

/** Returns `false` when a window still reads in the session. */
async function closeIfLeft(context: ModuleContext, id: string): Promise<boolean> {
  const claimed = await context.bodyOf(storagePort).claim(OPEN_SESSION, id);
  if (!claimed.ok) {
    toolsOf(context).tellReader(claimed.error);
    return true;
  }
  const claim = claimed.value;
  // To close it here would lose the rest of that session.
  if (claim === undefined) return false;
  try {
    await closeLeft(context, id);
  } finally {
    await claim.release();
  }
  return true;
}

/** Closes one session that is ours alone now. It is read again: the window that had it may have closed it meanwhile. */
async function closeLeft(context: ModuleContext, id: string): Promise<void> {
  const storage = context.bodyOf(storagePort);
  const { tellReader } = toolsOf(context);
  const left = await storage.read(OPEN_SESSION, id);
  if (!left.ok) {
    if (left.error.code === "RECORD_DAMAGED") {
      // Nothing can read it any more, and it would be told at every start.
      await storage.remove(OPEN_SESSION, id);
      tellReader({ code: "SESSION_DAMAGED", cause: left.error.cause });
    } else {
      // It stays: one that a newer app has written waits for its app.
      tellReader(left.error);
    }
    return;
  }
  if (left.value === undefined) return;
  // Unchanged: nobody knows what happened after it was saved.
  const session = { id, fields: left.value };
  const closed = await storage.turnInto(OPEN_SESSION, id, { factKind: SESSION, facts: [session] });
  if (!closed.ok) tellReader(closed.error);
  else if (closed.value === "done") sendEnded(context, session);
}
