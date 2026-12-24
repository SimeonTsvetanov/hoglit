// Where a wall of the room stands: slanted in the corner, or facing the reader (room.css). Two layers stand there, the drawing
// below everything on the floor and the buttons above it, and both turn as one.
import type { ReactNode } from "react";
import type { RoomView } from "../camera.ts";
import type { Wall } from "../places.ts";
import { placeBy } from "./place-by.ts";

interface OnWallProps {
  readonly wall: Wall;
  readonly view: RoomView["wall"];
  /** A tap beside everything that hangs there. Only the layer of the buttons has it. */
  readonly onTouch?: (wall: Wall) => void;
  readonly children: ReactNode;
}

/** Lays its children on a wall, in the units of the wall. While the other wall is near, they are gone. */
export function OnWall({ wall, view, onTouch, children }: OnWallProps): ReactNode {
  const isNear = view?.name === wall;
  const isAway = view !== undefined && !isNear;
  return (
    <div
      ref={placeBy({
        "--room-flat-x": `${String(view?.x ?? 0)}px`,
        "--room-flat-y": `${String(view?.y ?? 0)}px`,
        "--room-flat-scale": view?.scale ?? 1,
      })}
      className="room-wall"
      data-wall={wall}
      data-near={isNear}
      data-away={isAway}
      inert={isAway}
      onClick={
        onTouch &&
        (() => {
          onTouch(wall);
        })
      }
    >
      {children}
    </div>
  );
}
