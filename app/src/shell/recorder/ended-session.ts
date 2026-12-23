// What the rest of the app hears of a session that is stored for good.
import type { ModuleContext } from "@app/core/contracts";
import type { SessionRecord } from "@app/core/sessions";

/** Sends `session.ended`. Only for a session whose fact is stored, and once for each. */
export function sendEnded(context: ModuleContext, { id, fields }: SessionRecord): void {
  const { editionId, activeSeconds } = fields;
  context.send("session.ended", { sessionId: id, editionId, activeSeconds });
}
