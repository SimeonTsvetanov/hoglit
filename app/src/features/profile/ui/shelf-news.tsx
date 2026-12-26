// The quiet note on the shelf when something has come from another device. As long as the shelf stands there, it also keeps both sides
// the same. Everybody has this file, so all that knows the profile comes only for somebody who is signed in.
import { lazy, type ReactNode, Suspense, useEffect, useState } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { keepUp } from "../when-to-catch-up.ts";

const ArrivalNote = lazy(async () => ({
  default: (await import("./arrival-note.tsx")).ArrivalNote,
}));

/** Empty most of the time. */
export function ShelfNews({ context }: PartProps): ReactNode {
  const [isSignedIn, setIsSignedIn] = useState(false);
  useEffect(
    () =>
      keepUp(context, () => {
        setIsSignedIn(true);
      }),
    [context],
  );
  return (
    isSignedIn && (
      <Suspense>
        <ArrivalNote />
      </Suspense>
    )
  );
}
