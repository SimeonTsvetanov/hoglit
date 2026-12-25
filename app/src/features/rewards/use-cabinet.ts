// The cabinet for a component, and anew when something was earned.
import type { ModuleContext } from "@app/core/contracts";
import { useEffect, useState } from "react";
import { type CabinetView, openCabinet } from "./cabinet.ts";
import { followRewards } from "./follow-rewards.ts";

/** Opens the cabinet, and again after each new reward. */
export function useCabinet(context: ModuleContext): CabinetView {
  const [view, setView] = useState<CabinetView>({ state: "opening" });
  useEffect(() => {
    let newest = 0;
    const reload = async (): Promise<void> => {
      newest += 1;
      const mine = newest;
      const next = await openCabinet(context);
      if (mine === newest) setView(next); // or an older answer could come last and stay
    };
    const end = followRewards(reload);
    void reload();
    return () => {
      newest += 1; // what still comes belongs to nobody
      end();
    };
  }, [context]);
  return view;
}
