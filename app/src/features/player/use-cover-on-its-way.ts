// The two moments at which the player meets the shelf: the sound begins when it is seen how the recording is started, and the shelf
// hears where the cover was when the player goes.
import { type RefObject, useEffectEvent, useLayoutEffect } from "react";
import { leaveSound, startSound } from "../../shell/motion/index.ts";
import type { Listening } from "./listening.ts";

/**
 * Lets a recording begin by itself that was just taken off the shelf: whoever does that wants to hear it. The way back from the bar
 * changes nothing.
 *
 * @param cover - The box whose only child is the cover.
 */
export function useCoverOnItsWay(
  listening: Listening | undefined,
  cover: RefObject<HTMLElement | null>,
): void {
  const place = useEffectEvent(
    () => cover.current?.firstElementChild?.getBoundingClientRect() ?? new DOMRect(),
  );
  useLayoutEffect(() => {
    if (listening === undefined) return;
    const readNow = listening.current;
    let isHere = true;
    startSound({
      place,
      begin: () => {
        if (isHere) listening.play();
      },
    });
    return () => {
      isHere = false;
      const { isPlaying } = readNow();
      leaveSound(place(), isPlaying);
    };
  }, [listening]);
}
