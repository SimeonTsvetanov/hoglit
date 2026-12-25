// The records of the storage, for the screen, and anew when somebody has read.
import type { ModuleContext } from "@app/core/contracts";
import { localTimeOf } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";
import { readMoment } from "../../shell/daylight/index.ts";
import { type KeptReading, readKeptReading } from "../../shell/recorder/index.ts";
import { followReading } from "./read-anew.ts";

/** What is known of the reading now. */
type ReadingView = KeptReading | { readonly state: "reading" };

/** Reads all records, and again after each session, each finished book and each return to the app. */
export function useReading(context: ModuleContext): ReadingView {
  const [view, setView] = useState<ReadingView>({ state: "reading" });
  useEffect(() => {
    let newest = 0;
    const reload = async (): Promise<void> => {
      newest += 1;
      const mine = newest;
      const next = await readKeptReading(
        context.bodyOf(storagePort),
        localTimeOf(readMoment()).day,
      );
      if (mine === newest) setView(next); // or an older answer could come last and stay
    };
    // An app that was left open over night comes back to another "today".
    const reloadInSight = (): void => {
      if (document.visibilityState === "visible") void reload();
    };
    const end = followReading(reload); // before the first reading: what changes in between is otherwise lost
    document.addEventListener("visibilitychange", reloadInSight);
    void reload();
    return () => {
      newest += 1; // what still comes belongs to nobody
      end();
      document.removeEventListener("visibilitychange", reloadInSight);
    };
  }, [context]);
  return view;
}
