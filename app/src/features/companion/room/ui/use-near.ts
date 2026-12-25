// What of the room is near. A Back of the phone puts it back first, and only then leaves the room.
import { useEffect, useRef, useState } from "react";
import { addBackStep, dropBackStep } from "../../../../shell/layers/index.ts";
import { comeNear, type NearPlace } from "../near-place.ts";

const GIFT_BOX = '[data-thing="gift"]';

interface WhatIsNear {
  readonly near: NearPlace | undefined;
  readonly bringNear: (place: NearPlace) => void;
  /** Goes one step back: from what hangs on a wall to the wall, when the reader came from there. */
  readonly putBack: () => void;
}

/** Keeps what is near. The button of a thing that goes back gets the focus again. */
export function useNear(): WhatIsNear {
  const [near, setNear] = useState<NearPlace>();
  // The same way for every Back that comes later, however long ago its step was added.
  const path = useRef<readonly NearPlace[]>([]);
  const from = useRef<Element>(null);
  const goesBack = useRef(false);
  const go = (next: readonly NearPlace[]): void => {
    path.current = next;
    setNear(next.at(-1));
  };
  const goBack = (): void => {
    goesBack.current = true;
    go(path.current.slice(0, -1));
  };
  useEffect(() => {
    if (!goesBack.current) return;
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
      const next = comeNear(path.current, place);
      const longer = next.length - path.current.length;
      go(next);
      // From one thing to the next one Back is still enough.
      if (longer > 0) addBackStep(goBack);
      if (longer < 0) dropBackStep();
    },
    putBack: () => {
      if (path.current.length === 0) return;
      goBack();
      dropBackStep();
    },
  };
}
