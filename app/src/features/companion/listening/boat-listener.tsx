// While a recording plays and its player is closed, the hedgehog listens to it in its boat. The headphones are put onto the picture there from
// here, because the first screen draws that picture and has no room for what few moments need.
import type { Age, Mood } from "@app/core/companion";
import { openSound } from "@app/engines/player";
import { type ReactNode, useCallback, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { headOf } from "../drawing.ts";
import { findAtHome } from "../opening/at-home.ts";
import { ON_THE_LARGER_SHEET } from "../ui/hedgehog.tsx";
import { liftBy } from "./lift.ts";
import { HEADPHONES } from "./listening-scene.tsx";
import "./listening.css";

/** From so high, in the units of their drawing, the headphones come down onto the head, and so high they go when they are taken off. */
const LIFTED = 90;

interface BoatListenerProps {
  readonly age: Age;
  readonly mood: Mood;
}

/** Tells the box of the headphones how far it is lifted. listening.css moves it by that. */
const setLift = (box: HTMLElement | null): void => {
  if (box !== null) box.style.setProperty("--listening-lift", liftBy(LIFTED, box));
};

/** Puts the headphones on when a sound begins, and takes them off when it stops. */
export function BoatListener({ age, mood }: BoatListenerProps): ReactNode {
  const isPlaying = useIsPlaying();
  const [worn, setWorn] = useState<"no" | "yes" | "goingOff">("no");
  if (isPlaying && worn !== "yes") setWorn("yes");
  if (!isPlaying && worn === "yes") setWorn("goingOff");
  const home = worn === "no" ? null : findAtHome();
  // The headphones are drawn on a sheet like that of the picture below, so they lie on its head at every size.
  const sheet = home?.querySelector("svg")?.getAttribute("viewBox") ?? null;
  if (home === null || sheet === null) return null;
  // A box over the picture and no part of it: a phone moves a box by itself, and a part of a drawing it draws anew in every frame
  // (docs/DECISIONS.md, 2026-12-28).
  return createPortal(
    <span
      className="listening-worn"
      data-off={worn === "goingOff" || undefined}
      // Told anew with every drawing: a head that is drawn smaller now is lifted less far.
      ref={(box) => {
        setLift(box);
      }}
      onAnimationEnd={() => {
        if (!isPlaying) setWorn("no");
      }}
    >
      <svg viewBox={sheet} aria-hidden="true">
        <g transform={`${ON_THE_LARGER_SHEET} ${headOf(age, mood)}`}>
          <use href={HEADPHONES} />
        </g>
      </svg>
    </span>,
    home,
  );
}

/** Tells whether something is heard, and draws the component again only when that changes. */
function useIsPlaying(): boolean {
  const sound = useSyncExternalStore(openSound.subscribe, openSound.current);
  const subscribe = useCallback(
    (onChange: () => void) => sound?.subscribe(onChange) ?? (() => undefined),
    [sound],
  );
  return useSyncExternalStore(subscribe, () => sound?.current().isPlaying === true);
}
