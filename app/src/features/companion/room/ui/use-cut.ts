// Cuts off what nobody can see of a room, however the camera moves (../drawn-part.ts).
import { useState } from "react";
import type { RoomSizes, RoomView } from "../camera.ts";
import { cutTo, drawnPart, isSamePart } from "../drawn-part.ts";
import type { Box } from "../places.ts";

/** Returns the `clip-path` for the picture of the room. */
export function useCut({ page }: RoomSizes, { room }: RoomView): string {
  const [before, setBefore] = useState<Box>();
  const part = drawnPart(page, room, before);
  if (!isSamePart(before, part)) setBefore(part);
  return cutTo(part);
}
