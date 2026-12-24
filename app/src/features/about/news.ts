// The quiet note above the buttons of the shelf: that the app was updated, or that it can be put on the home screen. Each is
// shown once on this device, one at a time, and never to somebody who has not read or listened yet.
import { createSubscribers, type ModuleContext } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { useEffect, useSyncExternalStore } from "react";
import { claimHint, type InstallWay, useInstallWay } from "../../shell/layers/index.ts";

/** What the note says. */
export type News =
  { readonly about: "update"; readonly number: string } | { readonly about: "install" };

/** So long somebody has read or listened before the app offers to be installed: by then they know whether they want it. */
export const SECONDS_BEFORE_OFFER = 10 * 60;

/** What decides about the note. */
interface Asked {
  readonly context: ModuleContext;
  readonly way: InstallWay;
  /** Whether a finger works this device. On a computer without an offer of the browser there is no home screen. */
  readonly isTouched: boolean;
}

let shown: News | undefined;
let asked: Asked | undefined;
let last = Promise.resolve();
const subscribers = createSubscribers((cause) => {
  console.error("A function that follows the news of the shelf failed. Repair it:", cause);
});

/**
 * Finds the note that is due, and writes down that it was shown.
 *
 * @returns `undefined` when there is nothing to tell, and when the storage cannot say.
 */
export async function findNews({ context, way, isTouched }: Asked): Promise<News | undefined> {
  const sessions = await context.bodyOf(storagePort).list(SESSION);
  if (!sessions.ok) return undefined;
  const seconds = sessions.value.records.reduce((sum, { activeSeconds }) => sum + activeSeconds, 0);
  // Claimed for a new reader as well, who comes from no older version and has to hear nothing of it later.
  const { VERSIONS } = await import("./versions.ts");
  const [{ number }] = VERSIONS;
  const isNewHere = await claimHint(context, `feature.about.version-${number}`);
  if (isNewHere && seconds > 0) return { about: "update", number };
  const canInstall = way === "offered" || (way === "byHand" && isTouched);
  if (!canInstall || seconds < SECONDS_BEFORE_OFFER) return undefined;
  const isDue = await claimHint(context, "feature.about.install-offer");
  return isDue ? { about: "install" } : undefined;
}

/** Looks whether there is something to tell now. One after the other, so that two looks never show the same note twice. */
export function lookAgain(): Promise<void> {
  last = last.then(async () => {
    if (shown !== undefined || asked === undefined) return;
    try {
      shown = await findNews(asked);
    } catch {
      return; // because the file with the news did not come: nothing is missing without the note, and the next look tries again
    }
    if (shown !== undefined) subscribers.callAll();
  });
  return last;
}

/** Puts the note away. */
export function closeNews(): void {
  shown = undefined;
  subscribers.callAll();
}

/** Returns the note of the shelf, for as long as the reader has not answered it. */
export function useNews(context: ModuleContext): News | undefined {
  const way = useInstallWay();
  useEffect(() => {
    asked = { context, way, isTouched: matchMedia("(pointer: coarse)").matches };
    void lookAgain();
  }, [context, way]);
  return useSyncExternalStore(subscribers.add, () => shown);
}
