// What of the room is near. A Back of the phone puts it back first, and only then leaves the room.
import { useEffect, useRef, useState } from "react";
import { addBackStep, dropBackStep } from "../../../../shell/layers/index.ts";
import type { NearPlace } from "../places.ts";

const GIFT_BOX = '[data-thing="gift"]';

interface WhatIsNear {
  readonly near: NearPlace | undefined;
  readonly bringNear: (place: NearPlace) => void;
  readonly putBack: () => void;
}

/** Keeps what is near. The button of a thing that goes back gets the focus again. */
export function useNear(): WhatIsNear {
  const [near, setNear] = useState<NearPlace>();
  const hasStep = useRef(false);
  const from = useRef<Element>(null);
  const goesBack = useRef(false);
  const clear = (): void => {
    hasStep.current = false;
    goesBack.current = true;
    setNear(undefined);
  };
  useEffect(() => {
    if (near !== undefined || !goesBack.current) return;
    goesBack.current = false;
    // Only now everything of the room is there again. A thing that was put away has left no button: the box of gifts is the next.
    const button = from.current?.isConnected ? from.current : document.querySelector(GIFT_BOX);
    if (button instanceof HTMLElement) button.focus({ preventScroll: true });
  }, [near]);
  return {
    near,
    bringNear: (place) => {
      const button = document.activeElement;
      // A button on the panel goes with the panel: then the thing that it belongs to is the one to come back to.
      if (!button?.closest(".room-panel")) from.current = button;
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
