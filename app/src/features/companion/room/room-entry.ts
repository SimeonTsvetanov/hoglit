// The ship with its cabins, for its door (../entering/room-door.tsx). The screen waits for its pictures as it waits for its code, so that the room
// opens with everything in its place.
import type { ReactNode } from "react";
import { SHIP } from "../ship/pictures.ts";
import { ShipScreen, type ShipScreenProps } from "../ship/ui/ship-screen.tsx";
import { FIRST_GIFTS, PICTURES } from "./pictures.ts";

/** Loads the pictures and returns the screen. A picture that cannot be loaded leaves a gap, and the room opens all the same. */
export async function loadRoom(): Promise<(props: ShipScreenProps) => ReactNode> {
  const sources = new Set([...Object.values(PICTURES).map(({ src }) => src), FIRST_GIFTS, SHIP]);
  await Promise.allSettled(
    Array.from(sources, (src) => {
      const picture = new Image();
      picture.src = src;
      return picture.decode();
    }),
  );
  return ShipScreen;
}
