// What the reader does with the gifts: unwraps one, takes a thing into the hand, and puts it somewhere. The hand holds one thing
// at a time, and only while the room is being arranged.
import type { GiftCode } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { useState } from "react";
import { keepThings } from "../../things.ts";
import { arrange, type Arrangement, type KeptThings, movesFor } from "../arrangement.ts";
import { fits, GIFT_PLACE_NAMES, type GiftPlace } from "../gift-places.ts";
import type { NearPlace } from "../places.ts";

/** The gifts of the room, and what can be done with them now. */
export interface Gifts {
  readonly arrangement: Arrangement;
  readonly hand: GiftCode | undefined;
  /** What was put somewhere last, for a screen reader. */
  readonly lastPut: { readonly code: GiftCode; readonly place: GiftPlace | undefined } | undefined;
  /** Why the last change was not kept. */
  readonly failure: Failure | undefined;
  /** The places that answer a tap: those where the thing in the hand fits, or without one all that hold something. */
  readonly places: readonly GiftPlace[];
  /** Puts the thing in the hand there, or takes what is there into the hand. */
  readonly touchPlace: (place: GiftPlace) => void;
  readonly takeUp: (code: GiftCode) => void;
  readonly putIntoChest: () => void;
  /** Opens the box with the first gift that waits, and takes the gift into the hand. */
  readonly unwrap: () => void;
  readonly startArranging: () => void;
}

interface GiftsNeed {
  readonly context: ModuleContext;
  readonly level: number;
  readonly things: KeptThings;
  readonly near: NearPlace | undefined;
  readonly bringNear: (place: NearPlace) => void;
}

/** Keeps the hand, and writes down every change. */
export function useGifts({ context, level, things, near, bringNear }: GiftsNeed): Gifts {
  const [held, setHeld] = useState<GiftCode>();
  const [lastPut, setLastPut] = useState<Gifts["lastPut"]>();
  const [failure, setFailure] = useState<Failure>();
  const arrangement = arrange(level, things);
  const hand = near === "arrange" ? held : undefined; // whoever leaves lays down what is in the hand
  const hold = (code: GiftCode | undefined): void => {
    setHeld(code);
    if (near !== "arrange") bringNear("arrange");
  };
  const put = (place: GiftPlace | undefined): void => {
    if (hand === undefined) return;
    setHeld(undefined);
    setLastPut({ code: hand, place });
    void keepThings(context, movesFor(arrangement, hand, place)).then(setFailure);
  };
  return {
    arrangement,
    hand,
    lastPut,
    failure,
    places: GIFT_PLACE_NAMES.filter((place) =>
      hand === undefined ? arrangement.placed.has(place) : fits(hand, place),
    ),
    touchPlace: (place) => {
      if (hand === undefined) hold(arrangement.placed.get(place));
      else put(place);
    },
    takeUp: hold,
    putIntoChest: () => {
      put(undefined);
    },
    unwrap: () => {
      const [code] = arrangement.waiting;
      if (code === undefined) return;
      void keepThings(context, [{ code, place: undefined }]).then((failed) => {
        setFailure(failed);
        if (failed === undefined) hold(code);
      });
    },
    startArranging: () => {
      hold(undefined);
    },
  };
}
