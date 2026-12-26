// A number that counts up to where it is. The text is the whole number from the start: a screen reader hears no counting, and
// nothing beside it moves. What counts is drawn over it by counted-up.css.
import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { startMovement } from "../movement.ts";

/** Long enough to be seen, short enough that nobody waits for the number. */
const COUNT_MS = 900;

interface CountedUpProps {
  readonly amount: number;
  /** Writes an amount as it is read, such as "3 h 20 min". */
  readonly write: (amount: number) => string;
}

/**
 * Draws the number. Another one counts on from the one before.
 *
 * @example
 * <CountedUp amount={seconds} write={(one) => writeSeconds(one, language)} />
 */
export function CountedUp({ amount, write }: CountedUpProps): ReactNode {
  const place = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const show = useEffectEvent((now: number) => {
    shown.current = now;
    if (now === amount) place.current?.removeAttribute("data-counting");
    else place.current?.setAttribute("data-counting", write(now));
  });
  useEffect(() => {
    const from = shown.current;
    return startMovement((elapsedMs) => {
      const left = 1 - Math.min(elapsedMs / COUNT_MS, 1);
      show(Math.round(amount - (amount - from) * left ** 3)); // quick at first, and slow at its end
      return left === 0 ? "still" : "moving";
    });
  }, [amount]);
  return (
    <span className="counted-up" ref={place}>
      {write(amount)}
    </span>
  );
}
