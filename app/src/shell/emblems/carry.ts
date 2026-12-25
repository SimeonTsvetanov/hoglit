// A reward on its way from the cabinet into the room. The two belong to different modules, which do not know each other: what one
// gives and the other takes lies here for the moment between.
import { createSubscribers } from "@app/core/contracts";
import type { RewardCode } from "@app/core/rewards";
import { useEffect, useEffectEvent, useSyncExternalStore } from "react";

let carried: RewardCode | undefined;
const subscribers = createSubscribers((cause) => {
  console.error("A function that waits for a carried reward failed. Repair it:", cause);
});

/** Takes a reward along to the room: to the one that lies open below already, or to the next that opens. */
export function carryReward(code: RewardCode): void {
  carried = code;
  subscribers.callAll();
}

/** Calls `onArrive` for a reward that was carried here, once for each: the next time the room opens as always. */
export function useCarriedReward(onArrive: (code: RewardCode) => void): void {
  const code = useSyncExternalStore(subscribers.add, () => carried);
  const arrive = useEffectEvent(onArrive);
  useEffect(() => {
    if (code === undefined) return;
    carried = undefined;
    arrive(code);
  }, [code]);
}
