// A tour of the finished ship, for whoever wants to see all that there will be. It is offered nowhere: the seventh tap on the sign of the app
// in About opens it (../../about/ui/about-screen.tsx), and so does its address.
import { storagePort } from "@app/platform/storage";
import { type ReactNode, useEffect, useSyncExternalStore } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { RoomDoor } from "../entering/room-door.tsx";
import { isOnTour, keepIn, onTourChange } from "./kept-by.ts";
import { createTourStorage } from "./tour-storage.ts";

/** Goes aboard as always, but with the storage of a tour for as long as the screen is there. */
export function TourScreen({ context }: PartProps): ReactNode {
  const isReady = useSyncExternalStore(onTourChange, isOnTour);
  useEffect(() => {
    keepIn(createTourStorage(context.bodyOf(storagePort)));
    return () => {
      keepIn(undefined);
    };
  }, [context]);
  return isReady && <RoomDoor context={context} />;
}
