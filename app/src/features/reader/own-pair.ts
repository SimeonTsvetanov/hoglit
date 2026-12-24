// The page of two colours that the reader has made, for the sheets that show it. There is one: another one takes its place.
import { createSubscribers, type ModuleContext } from "@app/core/contracts";
import { idOfPair, OWN_PAGE_COLOURS, type PairId } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { useEffect, useSyncExternalStore } from "react";

/** What is known of it. */
interface OwnPairView {
  /** Whether the storage has answered. */
  readonly isRead: boolean;
  readonly pair: PairId | undefined;
}

let view: OwnPairView = { isRead: false, pair: undefined };
let reading: Promise<void> | undefined;

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the own colours failed. Repair it:", cause);
});

/** Shows another pair wherever one is shown. */
export function showPair(pair: PairId | undefined): void {
  view = { isRead: true, pair };
  subscribers.callAll();
}

async function readPair({ bodyOf }: ModuleContext): Promise<void> {
  const list = await bodyOf(storagePort).list(OWN_PAGE_COLOURS);
  const last = list.ok ? list.value.records.at(-1) : undefined;
  showPair(last && idOfPair(last));
}

/** Returns the pair that is shown now. */
export const shownPair = (): PairId | undefined => view.pair;

/** Returns the pair, and draws the component again when it changes. */
export function useOwnPair(context: ModuleContext): OwnPairView {
  useEffect(() => {
    reading ??= readPair(context);
  }, [context]);
  return useSyncExternalStore(subscribers.add, () => view);
}
