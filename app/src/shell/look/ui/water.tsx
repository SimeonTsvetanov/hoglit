// The water of the tide (L9): the lower part of a screen. Its styles are in water.css, and its movement too: it sways when the
// screen opens and when it is touched, and comes to rest by itself.
import { type ReactNode, useRef, useState } from "react";

// The drawing is 800 wide and 48 high, and the style stretches it over the page. The water begins in the middle, at 24.
// Each line goes on beyond both edges, for the moment in which the water sways. What sways are two boxes, each with its drawing: a
// phone moves a box as a finished picture, and a line inside a drawing it would draw anew in every frame.
const FAR_WAVE =
  "M-80 22Q-30 21 0 16C70 4 150 2 240 12S420 24 520 12S720 2 800 10Q840 13 880 12V48H-80Z";
const NEAR_WAVE =
  "M-80 14Q-30 16 0 20C60 28 130 27 210 19S370 9 470 18S650 29 800 17Q840 14 880 16";
/** Short lines of light on the water, as in the approved drawings. */
const GLINTS = "M70 38H128M330 34H372M560 41H640";
/** The sheet with what lies beyond its edges: a tenth of its width on either side. */
const SHEET = "-80 0 960 48";

interface WaterProps {
  /** `true` where the screen itself stands above the water: it is then only as high as what stands on it. */
  readonly isLow?: boolean;
  readonly children: ReactNode;
}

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
export function Water({ isLow = false, children }: WaterProps): ReactNode {
  const surface = useRef<HTMLDivElement>(null);
  const [swaysBegun, setSwaysBegun] = useState(1);
  const sway = (): void => {
    // Water that still sways goes on: from the beginning it would jump.
    if (surface.current?.getAnimations({ subtree: true }).length === 0) {
      setSwaysBegun(swaysBegun + 1);
    }
  };
  return (
    <div className={isLow ? "water water--low" : "water"} onPointerDown={sway}>
      <div
        key={swaysBegun} // a drawing that is new sways
        ref={surface}
        className="water-surface"
        aria-hidden="true"
      >
        <div className="water-band water-band--far">
          <svg viewBox={SHEET} preserveAspectRatio="none">
            <path className="water-far" d={FAR_WAVE} />
          </svg>
        </div>
        <div className="water-band">
          <svg viewBox={SHEET} preserveAspectRatio="none">
            <path className="water-near" d={`${NEAR_WAVE}V48H-80Z`} />
            <path className="water-light" d={NEAR_WAVE} />
            <path className="water-light water-glint" d={GLINTS} />
          </svg>
        </div>
      </div>
      {children}
    </div>
  );
}
