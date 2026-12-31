// Our own voices on their way to the device. There is one way for the whole app, so that it goes on while the sheet is closed.
import { createSubscribers, type Failure } from "@app/core/contracts";
import type { MoreVoices } from "@app/platform/voice";
import { useEffect, useSyncExternalStore } from "react";

/** Below 1 the device makes a sentence more slowly than a listener hears it. A guess can be twice as good as the truth. */
const TOO_SLOW = 2;

/** What the sheet draws. Never changed: a new one takes its place. */
export interface OwnVoicesView {
  /** Missing until the device has told. */
  readonly areHere: boolean | undefined;
  /** How much of them is here, from 0 to 1. Missing when they are not on their way. */
  readonly coming: number | undefined;
  readonly isSlow: boolean;
  readonly failure: Failure | undefined;
}

let view: OwnVoicesView = {
  areHere: undefined,
  coming: undefined,
  isSlow: false,
  failure: undefined,
};
let stopping: AbortController | undefined;
const subscribers = createSubscribers((cause) => {
  console.error("What shows our own voices was not drawn. The cause follows.", cause);
});

const current = (): OwnVoicesView => view;

function show(change: Partial<OwnVoicesView>): void {
  view = { ...view, ...change };
  subscribers.callAll();
}

/** Looks whether they are here, and, when not, whether this device is fast enough for them. */
async function look(more: MoreVoices): Promise<void> {
  const areHere = await more.areHere();
  show({ areHere });
  if (!areHere) show({ isSlow: (await more.guessPace()) < TOO_SLOW });
}

/**
 * Fetches them.
 *
 * @returns Whether they are here now.
 */
export async function bringVoices(more: MoreVoices): Promise<boolean> {
  if (stopping !== undefined) return false;
  const stop = new AbortController();
  stopping = stop;
  show({ coming: 0, failure: undefined });
  const brought = await more.bring({
    onProgress: (coming) => {
      show({ coming });
    },
    signal: stop.signal,
  });
  stopping = undefined;
  const areHere = brought.ok && brought.value;
  show({ areHere, coming: undefined, failure: brought.ok ? undefined : brought.error });
  return areHere;
}

/** Stops them. What has come whole is not fetched again. */
export function stopVoices(): void {
  stopping?.abort();
}

/** Removes them from the device. */
export async function removeVoices(more: MoreVoices): Promise<void> {
  await more.remove();
  show({ areHere: false, failure: undefined });
}

/** Returns how it stands with them, and draws the component again with each change. */
export function useOwnVoices(more: MoreVoices): OwnVoicesView {
  useEffect(() => {
    void look(more);
  }, [more]);
  return useSyncExternalStore(subscribers.add, current);
}
