// The still water of the tide (L9): the lower part of a screen. Its styles are in water.css. When shell.motion brings the
// water that moves, it takes the place of the drawing here and the screens stay as they are.
import type { ReactNode } from "react";

// The drawing is 800 wide and 48 high, and the style stretches it over the page. The water begins in the middle, at 24.
const FAR_WAVE = "M0 16C70 4 150 2 240 12S420 24 520 12S720 2 800 10V48H0Z";
const NEAR_WAVE = "M0 20C60 28 130 27 210 19S370 9 470 18S650 29 800 17";
/** Short lines of light on the water, as in the approved drawings. */
const GLINTS = "M70 38H128M330 34H372M560 41H640";

/**
 * Lets its children stand on the water, one under the other. It fills what a title leaves of the page, and grows with them.
 *
 * It draws only colours, so a text on it needs no plate behind it.
 *
 * @example
 * <Screen title={say("shelf.title")}>
 *   <Water><p>{say("shelf.empty")}</p></Water>
 * </Screen>
 */
export function Water({ children }: { readonly children: ReactNode }): ReactNode {
  return (
    <div className="water">
      <svg
        className="water-surface"
        viewBox="0 0 800 48"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path className="water-far" d={FAR_WAVE} />
        <path className="water-near" d={`${NEAR_WAVE}V48H0Z`} />
        <path className="water-light" d={NEAR_WAVE} />
        <path className="water-light water-glint" d={GLINTS} />
      </svg>
      {children}
    </div>
  );
}
