// The sessions of this window that end just now. A file of its own: the start of the app needs this, and not what counts a session.
const ending = new Set<Promise<void>>();

/** Remembers that a session is being stored for good, until it is. */
export function noteEnding(end: Promise<void>): void {
  ending.add(end);
  void end.then(() => ending.delete(end));
}

/** Waits until every session is stored that has ended in this window. */
export async function waitForEnding(): Promise<void> {
  await Promise.all(ending);
}
