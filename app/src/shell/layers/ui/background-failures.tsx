// What went wrong while no screen was waiting for an answer: at the start, or later in the background.
import type { ErrorCode, Failure } from "@app/core/contracts";
import { type CSSProperties, type ReactNode, useState } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import type { ScreenPage } from "../lay-out-screens.ts";
import { layersWords } from "../words.ts";
import { FailureNote } from "./failure-note.tsx";

interface BackgroundFailuresProps {
  readonly failures: readonly Failure[];
  /** The page it stands on: a note over both would lie on the hinge. */
  readonly page: Exclude<ScreenPage, "both">;
  /** Where that page stands. */
  readonly place: CSSProperties;
  /** Whether an alert lies over everything. */
  readonly isCovered: boolean;
  /** Called before a note disappears, together with the button that has the focus. */
  readonly onClose: () => void;
}

/** Tells once each failure that belongs to no screen, however many modules met it, until the reader closes the note. */
export function BackgroundFailures({
  failures,
  page,
  place,
  isCovered,
  onClose,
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
              onClose();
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
