// What a tap in the room does: it brings a thing near, opens its screen on the page beside, or puts back what is near.
import type { KeyboardEvent, MouseEvent } from "react";
import type { NearPlace } from "../near-place.ts";
import { isWall } from "../places.ts";
import { useNear } from "./use-near.ts";
import type { Ways } from "./use-ways.ts";

/** The things that open their screen at once while there is a page beside the room (docs/SPEC.md, S-071). */
const OPENS_BESIDE = {
  calendar: "month",
  bookcase: "shelf",
  ruler: "growth",
} as const satisfies Readonly<Partial<Record<NearPlace, keyof Ways>>>;

const opensBeside = (place: NearPlace): place is keyof typeof OPENS_BESIDE => place in OPENS_BESIDE;

interface Touches {
  readonly near: NearPlace | undefined;
  readonly touch: (place: NearPlace) => void;
  /** Brings it near, whatever is near now. */
  readonly bringNear: (place: NearPlace) => void;
  readonly putBack: () => void;
  /** Escape goes back into the room first, and only then out of it. */
  readonly putBackFirst: (event: KeyboardEvent) => void;
  /** A tap beside everything puts back what is near, as it closes a sheet. */
  readonly putBackBeside: (event: MouseEvent) => void;
}

/** Keeps what is near, and says what each tap and Escape does with it. */
export function useTouches(ways: Ways): Touches {
  const { near, bringNear, putBack } = useNear();
  return {
    near,
    bringNear,
    putBack,
    touch: (place) => {
      const goBeside = ways.isBeside && opensBeside(place) ? ways[OPENS_BESIDE[place]] : undefined;
      if (goBeside) goBeside();
      else if (near !== undefined && near !== "arrange" && isWall(place)) putBack();
      else bringNear(place);
    },
    putBackFirst: (event) => {
      if (event.key !== "Escape" || near === undefined) return;
      event.preventDefault(); // or the same key would leave the room too
      putBack();
    },
    putBackBeside: ({ target }) => {
      const isBeside =
        target instanceof Element && !target.closest("button, .room-panel, .room-wall");
      // Whoever arranges the room taps many times, and not always exactly: only the X ends it.
      if (isBeside && near !== "arrange") putBack();
    },
  };
}
