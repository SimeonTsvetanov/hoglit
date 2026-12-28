// What the reader does with the gifts, the furniture and the rewards: looks at one where it is, unwraps a gift, takes a thing into the
// hand, and puts it somewhere, also in another cabin. The hand holds one thing at a time, and only while a cabin is being arranged.
import type { CabinCode } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import { useState } from "react";
import { useCarriedReward } from "../../../../shell/emblems/index.ts";
import { type MedalCode, medalOf } from "../../medal-codes.ts";
import type { ThingCode } from "../../thing-codes.ts";
import { keepThings } from "../../things.ts";
import { arrange, type Arrangement, fitsIn, type KeptThings, movesFor } from "../arrangement.ts";
import { fits, type GiftPlace, placesIn } from "../gift-places.ts";
import { type NearPlace, nearSpot, wallFor } from "../near-place.ts";

/** The gifts of the room, and what can be done with them now. */
export interface Gifts {
  readonly arrangement: Arrangement;
  /** What lies in the chest and has a place in the cabin that is seen: gifts with furniture, and rewards. */
  readonly chestHere: Readonly<Record<"things" | "medals", readonly ThingCode[]>>;
  readonly hand: ThingCode | undefined;
  /** What was put somewhere last, for a screen reader. */
  readonly lastPut: { readonly code: ThingCode; readonly place: GiftPlace | undefined } | undefined;
  /** Why the last change was not kept. */
  readonly failure: Failure | undefined;
  /**
   * The places that answer a tap. With a thing in the hand those where it fits. Else all that hold something, and on the wall
   * that faces the reader the free ones too, for which there is something in the chest.
   */
  readonly places: readonly GiftPlace[];
  /**
   * Shows what is there, and nothing moves. While the room is arranged it puts the thing in the hand there, or takes what is
   * there into the hand.
   */
  readonly touchPlace: (place: GiftPlace) => void;
  /** Lists what is nowhere and would fit there. */
  readonly choicesFor: (place: GiftPlace) => readonly ThingCode[];
  /** Puts a thing from the chest there. What was there goes into the chest. */
  readonly putThere: (code: ThingCode, place: GiftPlace) => void;
  /** Puts away what is there. It stays the reader's. */
  readonly clearPlace: (place: GiftPlace) => void;
  /** Takes what is there into the hand, for one move: then it is shown at its new place. */
  readonly moveFrom: (place: GiftPlace) => void;
  readonly takeUp: (code: ThingCode) => void;
  readonly putIntoChest: () => void;
  /** Opens the box with the first gift that waits, and takes the gift into the hand. */
  readonly unwrap: () => void;
  readonly startArranging: () => void;
  /** Keeps that a thing is the reader's from now on. It lies in the chest. */
  readonly keep: (codes: readonly ThingCode[]) => void;
}

interface GiftsNeed {
  readonly context: ModuleContext;
  /** What the hedgehog has reached: its level and its steps. */
  readonly reached: Parameters<typeof arrange>[0];
  /** The cabin that is seen. */
  readonly cabin: CabinCode;
  readonly things: KeptThings;
  /** The rewards that were earned. */
  readonly medals: readonly MedalCode[];
  readonly near: NearPlace | undefined;
  readonly bringNear: (place: NearPlace) => void;
}

/** Lists what is nowhere and would fit there. */
const choicesFor = (place: GiftPlace, { chest, medals }: Arrangement): readonly ThingCode[] =>
  [...chest, ...medals].filter((code) => fits(code, place));

/**
 * Says whether an empty hand can touch a place: something is there, or the place is on the wall that faces the reader and
 * something waits in the chest that would fit there.
 */
function isTouched(
  near: NearPlace | undefined,
  place: GiftPlace,
  arrangement: Arrangement,
): boolean {
  if (arrangement.placed.has(place)) return true;
  const wall = near && wallFor(near);
  const isOnIt = wall !== undefined && wall === wallFor(nearSpot(place));
  return isOnIt && choicesFor(place, arrangement).length > 0;
}

interface Changes extends Pick<Gifts, "lastPut" | "failure"> {
  readonly put: (code: ThingCode, place: GiftPlace | undefined) => void;
  readonly keep: (codes: readonly ThingCode[]) => void;
  /** Opens the first gift that waits, and tells which it was once that is kept. */
  readonly openNext: (onOpen: (code: ThingCode) => void) => void;
}

/** Writes down every change. */
function useChanges(context: ModuleContext, arrangement: Arrangement): Changes {
  const [lastPut, setLastPut] = useState<Gifts["lastPut"]>();
  const [failure, setFailure] = useState<Failure>();
  return {
    lastPut,
    failure,
    put: (code, place) => {
      setLastPut({ code, place });
      void keepThings(context, movesFor(arrangement, code, place)).then(setFailure);
    },
    keep: (codes) => {
      void keepThings(
        context,
        codes.map((code) => ({ code, place: undefined })),
      ).then(setFailure);
    },
    openNext: (onOpen) => {
      const [code] = arrangement.waiting;
      if (code === undefined) return;
      void keepThings(context, [{ code, place: undefined }]).then((failed) => {
        setFailure(failed);
        if (failed === undefined) onOpen(code);
      });
    },
  };
}

/** Keeps the hand, and says what each touch does. */
export function useGifts(need: GiftsNeed): Gifts {
  const { context, reached, cabin, things, medals, near, bringNear } = need;
  const [held, setHeld] = useState<{ readonly code: ThingCode; readonly isOneMove: boolean }>();
  const arrangement = arrange(reached, things, medals);
  const { lastPut, failure, put, keep, openNext } = useChanges(context, arrangement);
  const hand = near === "arrange" ? held?.code : undefined; // whoever leaves lays down what is in the hand
  const hold = (code: ThingCode | undefined, isOneMove = false): void => {
    setHeld(code && { code, isOneMove });
    if (near !== "arrange") bringNear("arrange");
  };
  useCarriedReward((code) => {
    if (medals.includes(medalOf(code))) hold(medalOf(code));
  });
  const putHand = (place: GiftPlace | undefined): void => {
    if (held === undefined || hand === undefined) return;
    setHeld(undefined);
    put(hand, place);
    if (held.isOneMove && place !== undefined) bringNear(nearSpot(place));
  };
  const thingAt = (place: GiftPlace): ThingCode | undefined => arrangement.placed.get(place);
  const isForHere = fitsIn(cabin);
  return {
    arrangement,
    chestHere: {
      things: arrangement.chest.filter(isForHere),
      medals: arrangement.medals.filter(isForHere),
    },
    hand,
    lastPut,
    failure,
    places: placesIn(cabin).filter((place) =>
      hand === undefined ? isTouched(near, place, arrangement) : fits(hand, place),
    ),
    touchPlace: (place) => {
      if (near !== "arrange") bringNear(nearSpot(place));
      else if (hand === undefined) hold(thingAt(place));
      else putHand(place);
    },
    choicesFor: (place) => choicesFor(place, arrangement),
    putThere: put,
    clearPlace: (place) => {
      const code = thingAt(place);
      if (code !== undefined) put(code, undefined);
    },
    moveFrom: (place) => {
      hold(thingAt(place), true);
    },
    takeUp: hold,
    putIntoChest: () => {
      putHand(undefined);
    },
    unwrap: () => {
      openNext(hold);
    },
    startArranging: () => {
      hold(undefined);
    },
    keep,
  };
}
