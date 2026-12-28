// How the hedgehog leaps: the browser moves it along the steps of its way.
import { move } from "./pieces.ts";
import type { ThrownStep } from "./thrown.ts";

interface Leap {
  readonly steps: readonly ThrownStep[];
  readonly delay: number;
  readonly duration: number;
  /** Whether it stays where it lands. A leap that ends in its own place needs no hold: `"backwards"`. */
  readonly fill?: "both" | "backwards";
}

/** Lets the hedgehog leap. Returns the leap, for whoever waits for its end. */
export function leap(
  figure: HTMLElement,
  { steps, delay, duration, fill = "both" }: Leap,
): Animation {
  return figure.animate(
    steps.map(({ x, y, size }) => ({ transform: `${move(x, y)} scale(${size.toFixed(4)})` })),
    { delay, duration, fill },
  );
}
