// How the hedgehog leaps: the browser moves it along the steps of its way.
import { move } from "./pieces.ts";
import type { ThrownStep } from "./thrown.ts";

interface Leap {
  readonly steps: readonly ThrownStep[];
  readonly delay: number;
  readonly duration: number;
}

/** Lets the hedgehog leap. */
export function leap(figure: HTMLElement, { steps, delay, duration }: Leap): void {
  figure.animate(
    steps.map(({ x, y, size }) => ({ transform: `${move(x, y)} scale(${size.toFixed(4)})` })),
    { delay, duration, fill: "both" },
  );
}
