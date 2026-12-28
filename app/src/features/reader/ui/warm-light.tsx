// The warm light over a page: whatever lies below it loses some of its blue and a little of its green, a picture as much as
// the paper. Nothing on the page changes, so no line of the text moves.
import type { ReactNode } from "react";
import "./warm-light.css";

interface WarmLightProps {
  /** How much of the warmest light, from 0 to 100. At 0 nothing is drawn, or every turn of a page would pay for it. */
  readonly percent: number;
}

/** Belongs last into a layer of its own, such as the page of a screen, that has a ground and `isolation: isolate`: without a ground it is a coloured sheet. */
export function WarmLight({ percent }: WarmLightProps): ReactNode {
  if (percent === 0) return null;
  return (
    <div
      className="reader-warm-light"
      aria-hidden="true"
      ref={(light) => {
        light?.style.setProperty("opacity", String(percent / 100));
      }}
    />
  );
}
