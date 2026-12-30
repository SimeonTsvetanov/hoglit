// Takes back time that the reader has written down by hand. Beside "Delete my reading history" the only one that deletes a fact, and it
// can reach no session that a screen has counted.
import type { ModuleContext, Result } from "@app/core/contracts";
import { isByHand, SESSION } from "@app/core/sessions";
import { eraserPort } from "@app/platform/storage";

/**
 * Deletes it for good, and lets everybody who counts hear of it.
 *
 * @param context - The context of `shell.recorder`.
 * @param sessionId - What `addByHand` has made. Any other session stays.
 */
export async function removeByHand(
  context: ModuleContext,
  sessionId: string,
): Promise<Result<void>> {
  const removed = await context.bodyOf(eraserPort).erase(({ list }) => ({
    gone: [
      {
        kind: SESSION,
        ids: list(SESSION)
          .records.filter((session) => session.id === sessionId && isByHand(session))
          .map(({ id }) => id),
      },
    ],
  }));
  if (removed.ok) context.send("session.removed", { sessionId });
  return removed;
}
