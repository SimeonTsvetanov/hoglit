// What went wrong while no screen was waiting for an answer: at the start, or later in the background.
import type { ErrorCode, Failure } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { FailureNote } from "./failure-note.tsx";
import type { NotePlace } from "./quiet-note.tsx";

interface BackgroundFailuresProps extends NotePlace {
  readonly failures: readonly Failure[];
}

/** Tells once each failure that belongs to no screen, however many modules met it, until the reader closes the note. */
export function BackgroundFailures({
  failures,
  page,
  place,
  isCovered,
  returnFocus,
}: BackgroundFailuresProps): ReactNode {
  const say = useWords(layersWords);
  const [closed, setClosed] = useState<readonly ErrorCode[]>([]);
  const failureByCode = new Map(failures.map((failure) => [failure.code, failure]));
  const open = [...failureByCode.values()].filter(({ code }) => !closed.includes(code));
  if (open.length === 0) return null;
  return (
    <div className="layers-notes" inert={isCovered} data-page={page} style={place}>
      {open.map((failure) => (
        <FailureNote key={failure.code} failure={failure}>
          <Button
            onClick={() => {
              returnFocus();
              setClosed([...closed, failure.code]);
            }}
          >
            {say("close")}
          </Button>
        </FailureNote>
      ))}
    </div>
  );
}
