// While a recording plays and its player is closed, the hedgehog listens to it in its boat. The headphones are put onto the picture there from
// here, because the first screen draws that picture and has no room for what few moments need.
import type { Age, Mood } from "@app/core/companion";
import { openSound } from "@app/engines/player";
import { type ReactNode, useCallback, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { headOf } from "../drawing.ts";
import { findAtHome } from "../opening/at-home.ts";
import { ON_THE_LARGER_SHEET } from "../ui/hedgehog.tsx";
import { HEADPHONES } from "./listening-scene.tsx";
import "./listening.css";

interface BoatListenerProps {
  readonly age: Age;
  readonly mood: Mood;
}

/** Puts the headphones on when a sound begins, and takes them off when it stops. */
export function BoatListener({ age, mood }: BoatListenerProps): ReactNode {
  const isPlaying = useIsPlaying();
  const [worn, setWorn] = useState<"no" | "yes" | "goingOff">("no");
  if (isPlaying && worn !== "yes") setWorn("yes");
  if (!isPlaying && worn === "yes") setWorn("goingOff");
  const home = worn === "no" ? null : findAtHome();
  if (home === null) return null;
  return createPortal(
    <g transform={ON_THE_LARGER_SHEET}>
      <g transform={headOf(age, mood)}>
        <g
          className="listening-worn"
          data-off={worn === "goingOff" || undefined}
          onAnimationEnd={() => {
            if (!isPlaying) setWorn("no");
          }}
        >
          <use href={HEADPHONES} />
        </g>
      </g>
    </g>,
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
