// What stands in the place of a note that was just removed: it can come back for as long as that place is open.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { notesWords } from "../words.ts";
import "./removed-line.css";

/** Draws "Removed" with "Undo". Nothing counts down, so nobody has to be quick. */
export function RemovedLine({
  onUndo,
}: {
  readonly onUndo: () => Promise<Failure | undefined>;
}): ReactNode {
  const say = useWords(notesWords);
  const [failure, setFailure] = useState<Failure>();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The button that was pressed has gone with its note.
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="notes-removed">
      {failure && <FailureNote failure={failure} />}
      <p role="status">{say("removed")}</p>
      <Button ref={button} onClick={() => void onUndo().then(setFailure)}>
        {say("undo")}
      </Button>
    </div>
  );
}
