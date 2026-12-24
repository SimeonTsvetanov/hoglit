// The keys that turn a page, for as long as the page is in front.
import type { ModuleContext, TurnWay } from "@app/core/contracts";
import { keysPort } from "@app/platform/keys";
import { useEffect, useEffectEvent } from "react";
import { useIsTop } from "../../shell/layers/index.ts";

/** Turns with each press. Not while a sheet or an alert is open: the keys then belong to that. */
export function useTurnKeys(context: ModuleContext, onTurn: (way: TurnWay) => void): void {
  const isTop = useIsTop();
  const turn = useEffectEvent(onTurn);
  useEffect(() => {
    if (!isTop) return;
    return context.bodyOf(keysPort).listen((way) => {
      turn(way);
    });
  }, [context, isTop]);
}
