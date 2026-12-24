// What of the room is near. A Back of the phone puts it back first, and only then leaves the room.
import { useRef, useState } from "react";
import { addBackStep, dropBackStep } from "../../../../shell/layers/index.ts";
import type { NearPlace } from "../places.ts";

interface NearThing {
  readonly near: NearPlace | undefined;
  readonly bringNear: (place: NearPlace) => void;
  readonly putBack: () => void;
}

/** Keeps what is near. The button of a thing that goes back gets the focus again. */
export function useNear(): NearThing {
  const [near, setNear] = useState<NearPlace>();
  const hasStep = useRef(false);
  const from = useRef<Element>(null);
  const clear = (): void => {
    hasStep.current = false;
    setNear(undefined);
    if (from.current instanceof HTMLElement) from.current.focus({ preventScroll: true });
  };
  return {
    near,
    bringNear: (place) => {
      from.current = document.activeElement;
      setNear(place);
      if (hasStep.current) return; // from one thing to the next: one Back is still enough
      hasStep.current = true;
      addBackStep(clear);
    },
    putBack: () => {
      if (!hasStep.current) return;
      clear();
      dropBackStep();
    },
  };
}
