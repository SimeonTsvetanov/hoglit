// The room itself, for its door (../entering/room-door.tsx). The screen waits for its pictures as it waits for its code, so that the room
// opens with everything in its place.
import type { ReactNode } from "react";
import { GIFT_PICTURES, PICTURES } from "./pictures.ts";
import { RoomScreen, type RoomScreenProps } from "./ui/room-screen.tsx";

/** Loads the pictures and returns the screen. A picture that cannot be loaded leaves a gap, and the room opens all the same. */
export async function loadRoom(): Promise<(props: RoomScreenProps) => ReactNode> {
  const sources = new Set([...Object.values(PICTURES).map(({ src }) => src), GIFT_PICTURES]);
  await Promise.allSettled(
    Array.from(sources, (src) => {
      const picture = new Image();
      picture.src = src;
      return picture.decode();
    }),
  );
  return RoomScreen;
}
