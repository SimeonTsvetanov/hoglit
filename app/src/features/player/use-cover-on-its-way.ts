// The two moments at which the player meets the shelf: the cover comes to its place here, and the shelf hears where it was when the
// player goes. The sound is touched by neither: it begins and stops with the button.
import { type RefObject, useEffectEvent, useLayoutEffect } from "react";
import { landInPlayer, leaveSound } from "../../shell/motion/index.ts";
import type { Listening } from "./listening.ts";

/**
 * Takes the cover that was lifted off the shelf, and gives it back.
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
    landInPlayer(() => place());
    return () => {
      leaveSound(place(), readNow().isPlaying);
    };
  }, [listening]);
}
