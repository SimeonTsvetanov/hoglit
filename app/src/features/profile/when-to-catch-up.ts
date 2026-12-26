// When this device looks at the server: as the shelf comes, when the connection is back, when the reader comes back to the app, and a
// moment after something was read. It is asked by every reader, so it loads the rest only for somebody who is signed in.
import type { ModuleContext } from "@app/core/contracts";
import { SIGNED_IN, SIGNED_IN_ID } from "@app/platform/profile";
import { storagePort } from "@app/platform/storage";

/** What follows from a session, such as a reward, is written a moment later and goes along. */
const PAUSE_MS = 4000;

/** Who looks into another app for a moment has read nothing elsewhere. */
const LONG_AWAY_MS = 5 * 60 * 1000;

let waiting: ReturnType<typeof setTimeout> | undefined;

/** Catches up at once, when somebody is signed in. */
async function catchUpNow(context: ModuleContext, onSignedIn?: () => void): Promise<void> {
  const kept = await context.bodyOf(storagePort).read(SIGNED_IN, SIGNED_IN_ID);
  if (!kept.ok || kept.value === undefined) return;
  onSignedIn?.();
  const { lookUp, catchUp } = await import("./profile-store.ts");
  await lookUp(context);
  await catchUp(context);
}

/** Catches up in a moment. What happens until then goes along. */
export function catchUpSoon(_payload: unknown, context: ModuleContext): void {
  clearTimeout(waiting);
  waiting = setTimeout(() => void catchUpNow(context), PAUSE_MS);
}

/**
 * Catches up now, and then each time that it may be worth it, until the function that it returns is called.
 *
 * @param onSignedIn - Called each time, when somebody is signed in.
 */
export function keepUp(context: ModuleContext, onSignedIn: () => void): () => void {
  const stop = new AbortController();
  let leftAt = Date.now();
  const now = (): void => void catchUpNow(context, onSignedIn);
  addEventListener("online", now, stop);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") leftAt = Date.now();
      else if (Date.now() - leftAt > LONG_AWAY_MS) now();
    },
    stop,
  );
  now();
  return () => {
    stop.abort();
  };
}
