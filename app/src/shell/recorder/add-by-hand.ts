// Adds time with a book of paper, or in another app: what the reader writes down becomes a session at once.
import type { ModuleContext, Result } from "@app/core/contracts";
import { type HandTime, SESSION, writeByHand } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { appVersionOf } from "./app-version.ts";
import { sendEnded } from "./ended-session.ts";
import { toolsOf } from "./tools.ts";

/**
 * Stores it and sends `session.ended`, as after a book that was read here.
 *
 * @param context - The context of `shell.recorder`.
 */
export async function addByHand(context: ModuleContext, time: HandTime): Promise<Result<void>> {
  const { makeId, now } = toolsOf(context);
  const session = writeByHand(time, {
    id: makeId(),
    now: now(),
    appVersion: appVersionOf(context),
  });
  const added = await context.bodyOf(storagePort).add(SESSION, session.id, session.fields);
  if (added.ok) sendEnded(context, session);
  return added;
}
