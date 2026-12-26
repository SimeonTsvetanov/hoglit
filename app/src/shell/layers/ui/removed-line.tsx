// What stands in the place of something that was just removed: it can come back for as long as that place is open.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { FailureNote } from "./failure-note.tsx";

/**
 * Draws "Removed" with "Undo", in the place of a line of a list. Nothing counts down, so nobody has to be quick. Whoever draws it
 * keeps what was removed until the list closes.
 *
 * @example
 * {removed.has(id) ? <RemovedLine onUndo={() => store.undo(id)} /> : <Entry … />}
 */
export function RemovedLine({
  onUndo,
}: {
  readonly onUndo: () => Promise<Failure | undefined>;
}): ReactNode {
  const say = useWords(layersWords);
  const [failure, setFailure] = useState<Failure>();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The button that was pressed has gone with its note.
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="removed-line">
      {failure && <FailureNote failure={failure} />}
      <p role="status">{say("removed")}</p>
      <Button ref={button} onClick={() => void onUndo().then(setFailure)}>
        {say("undo")}
      </Button>
    </div>
  );
}
