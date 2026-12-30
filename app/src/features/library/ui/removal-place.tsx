// Where the shelf speaks of a removed book. What it says comes with the first removal (removal-note.tsx).
import { lazy, type ReactNode, Suspense } from "react";
import { useRemoval } from "../removal.ts";
import type { RemovalNoteProps } from "./removal-note.tsx";

const RemovalNote = lazy(() =>
  import("./removal-note.tsx").then((file) => ({ default: file.RemovalNote })),
);

/** Empty most of the time, and always there: a screen reader only speaks of what changes in a place it knows already. */
export function RemovalPlace(props: RemovalNoteProps): ReactNode {
  const { undoable, failure } = useRemoval();
  const isNeeded = undoable !== undefined || failure !== undefined;
  return (
    <div role="status">
      <Suspense>{isNeeded && <RemovalNote {...props} />}</Suspense>
    </div>
  );
}
