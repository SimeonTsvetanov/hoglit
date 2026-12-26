// What the hedgehog with the glass is seen doing: it looks for a moment even when the answer is there at once.
import { useEffect, useState } from "react";
import type { Seeking } from "../../../shell/layers/index.ts";
import { isStill } from "../../../shell/look/index.ts";

/** One look from eye to eye. Less would be a flicker beside an answer that is there with every letter. */
const LEAST_MS = 900;

/** Returns `looking` until a moment has gone by since `lookedFor` changed, then what the search says. */
export function useDoing(doing: Seeking, lookedFor: string): Seeking {
  const [settled, setSettled] = useState<string>();
  useEffect(() => {
    const timer = setTimeout(
      () => {
        setSettled(lookedFor);
      },
      isStill() ? 0 : LEAST_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [lookedFor]);
  return doing === "waiting" || settled === lookedFor ? doing : "looking";
}
