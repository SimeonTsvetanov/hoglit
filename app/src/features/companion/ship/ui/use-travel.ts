// Where the reader is, on the whole ship or in a cabin, and the way from one to the next.
import type { CabinCode } from "@app/core/companion";
import { type RefObject, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { isStill } from "../../../../shell/look/index.ts";
import { playTravel, type Way } from "../play-travel.ts";

/** The whole ship, or one of its cabins. */
export type Where = CabinCode | "ship";

/** What is seen now, and how to go somewhere else. */
export interface Travel {
  readonly at: Where;
  /** What is still seen while the reader is on the way. */
  readonly from: Where | undefined;
  /** Whether the reader has gone anywhere yet. */
  readonly hasMoved: boolean;
  readonly go: (to: Where) => void;
  /** The element that holds both layers. */
  readonly page: RefObject<HTMLDivElement | null>;
}

interface Position {
  readonly at: Where;
  readonly from: Where | undefined;
  readonly hasMoved: boolean;
}

function wayBetween(from: Where, to: Where, cabins: readonly CabinCode[]): Way {
  if (from === "ship") return "in";
  if (to === "ship") return "out";
  return cabins.indexOf(to) > cabins.indexOf(from) ? "on" : "back";
}

/**
 * Keeps where the reader is. With less motion the next place is simply there.
 *
 * @param start - Where the reader comes in.
 * @param cabins - The open cabins in their order: the next one comes from the right.
 */
export function useTravel(start: Where, cabins: readonly CabinCode[]): Travel {
  const [position, setPosition] = useState<Position>({
    at: start,
    from: undefined,
    hasMoved: false,
  });
  const { at, from, hasMoved } = position;
  const page = useRef<HTMLDivElement>(null);
  const play = useEffectEvent((): (() => void) | undefined => {
    if (from === undefined || page.current === null) return undefined;
    return playTravel(page.current, { from, to: at, way: wayBetween(from, at, cabins) }, () => {
      setPosition({ at, from: undefined, hasMoved: true });
    });
  });
  // Before anything is painted: the next place begins outside of the page.
  useLayoutEffect(() => play(), [at, from]);
  return {
    at,
    from,
    hasMoved,
    page,
    go: (to) => {
      if (to === at || from !== undefined) return;
      setPosition({ at: to, from: isStill() ? undefined : at, hasMoved: true });
    },
  };
}
