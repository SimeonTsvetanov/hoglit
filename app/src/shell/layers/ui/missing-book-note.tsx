// What the reader hears when an address names a book that is not on the shelf.
import type { CSSProperties, ReactNode } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import type { ScreenPage } from "../lay-out-screens.ts";
import { layersWords } from "../words.ts";

interface MissingBookNoteProps {
  readonly isShown: boolean;
  /** The page it stands on, as for the failures of the start. */
  readonly page: Exclude<ScreenPage, "both">;
  /** Where that page stands. */
  readonly place: CSSProperties;
  /** Whether an alert lies over everything. */
  readonly isCovered: boolean;
  readonly onClose: () => void;
}

/**
 * Says it in one sentence. Nothing has failed and nothing is lost, so it has no error code, and a screen reader finishes
 * what it is saying first (`status`).
 */
export function MissingBookNote({
  isShown,
  page,
  place,
  isCovered,
  onClose,
}: MissingBookNoteProps): ReactNode {
  const say = useWords(layersWords);
  return (
    // Always there, and empty most of the time: a screen reader only speaks of what changes in a place it knows already.
    <div
      role="status"
      inert={isCovered}
      {...(isShown && { className: "layers-notes", "data-page": page, style: place })}
    >
      {isShown && (
        <div className="layers-note" data-note="">
          <p>{say("bookMissing")}</p>
          <Button onClick={onClose}>{say("close")}</Button>
        </div>
      )}
    </div>
  );
}
