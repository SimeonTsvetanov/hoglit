// How fast this reader reads, from the sessions on the device.
import type { ModuleContext } from "@app/core/contracts";
import { learnSpeed, SESSION } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";

/** Returns the words per minute. Without a session, or when none can be read, it is the average that core.sessions names. */
export async function readSpeed({ bodyOf }: ModuleContext): Promise<number> {
  const sessions = await bodyOf(storagePort).list(SESSION);
  return learnSpeed(sessions.ok ? sessions.value.records : []);
}
