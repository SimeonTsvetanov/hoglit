// Waits until a thumb on a line rests, for what is too much for every movement: writing the choice, or laying out the pages.
import { useEffect, useRef } from "react";

/** So long the thumb rests before it counts, in milliseconds. Ours. */
const REST_MS = 150;

/**
 * Returns a function that calls the last one it was given once nobody has called it for a moment. If the component goes
 * before that, the last one counts all the same.
 */
export function useRest(): (act: () => void) => void {
  const waiting = useRef<{ readonly timer: number; readonly act: () => void }>(undefined);
  useEffect(
    () => () => {
      if (waiting.current === undefined) return;
      clearTimeout(waiting.current.timer);
      waiting.current.act();
    },
    [],
  );
  return (act) => {
    const actOnce = (): void => {
      waiting.current = undefined;
      act();
    };
    clearTimeout(waiting.current?.timer);
    waiting.current = { timer: window.setTimeout(actOnce, REST_MS), act: actOnce };
  };
}
