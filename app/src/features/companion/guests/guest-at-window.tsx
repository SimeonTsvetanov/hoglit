// The guest who leans on the sill of the window, on the wall of the room.
import type { VisitorCode } from "@app/core/companion";
import type { ReactNode } from "react";
import type { RoomLight } from "../room/room-light.ts";
import { Shade } from "../room/ui/drawings/shade.tsx";
import { Guest } from "./guest-icon.tsx";

/** The left half of the sill, beside what the reader has put there. */
const GUEST_BOX = { x: 81, y: 147, width: 62, height: 62 };

interface GuestAtWindowProps {
  readonly who: VisitorCode | undefined;
  readonly light: Pick<RoomLight, "darkness">;
}

/** Draws who has come. It leans in over the sill, so it is before the bars of the window and in the light of the room. */
export function GuestAtWindow({ who, light }: GuestAtWindowProps): ReactNode {
  return (
    who && (
      <Shade darkness={light.darkness}>
        <Guest of={who} box={GUEST_BOX} />
      </Shade>
    )
  );
}
