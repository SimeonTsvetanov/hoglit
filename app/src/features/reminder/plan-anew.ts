// Lets the plan of the reminders be written anew. A file of its own: every reader loads it after a session, and only a phone that
// reminds loads what works the plan out.

/** What writes the plan, once the app runs on such a phone. */
let writePlan: (() => Promise<void>) | undefined;

/** Names what writes the plan, for as long as the app runs. */
export function plansAreWrittenBy(write: () => Promise<void>): void {
  writePlan = write;
}

/** Writes the plan anew. Does nothing on a device that cannot remind. */
export async function planAnew(): Promise<void> {
  await writePlan?.();
}
