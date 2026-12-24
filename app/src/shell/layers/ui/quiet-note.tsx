// The frame of a note that tells of something without a failure: a missing book, a held-back book, a new version of the
// app.
import { type CSSProperties, type ReactNode, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { ScreenPage } from "../lay-out-screens.ts";

/** What `ShellNotes` gives every note: where it stands, and where the focus goes afterwards. */
export interface NotePlace {
  /** The page it stands on: over both it would lie on the hinge. */
  readonly page: Exclude<ScreenPage, "both">;
  /** Where that page stands. */
  readonly place: CSSProperties;
  /** Whether an alert lies over everything. */
  readonly isCovered: boolean;
  /** Puts the focus into the screens when a note disappears with the button that has it. */
  readonly returnFocus: () => void;
}

interface QuietNoteProps extends NotePlace {
  /** Whether there is something to say now. */
  readonly isShown: boolean;
  /** A sentence and the button for it. */
  readonly children: ReactNode;
}

/** Shows a note above the screens, which make room for it. A screen reader finishes what it is saying first (`status`). */
export function QuietNote({
  isShown,
  page,
  place,
  isCovered,
  returnFocus,
  children,
}: QuietNoteProps): ReactNode {
  return (
    // Always there, and empty most of the time: a screen reader only speaks of what changes in a place it knows already.
    <div
      role="status"
      inert={isCovered}
      {...(isShown && { className: "layers-notes", "data-page": page, style: place })}
    >
      {isShown && <Panel returnFocus={returnFocus}>{children}</Panel>}
    </div>
  );
}

/** The note itself, drawn only while it is shown. `data-note` lets the guard of double taps know it. */
function Panel({
  returnFocus,
  children,
}: Pick<QuietNoteProps, "returnFocus" | "children">): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const handOverFocus = useEffectEvent(() => {
    if (ref.current?.contains(document.activeElement)) returnFocus();
  });
  // A layout effect is ended while the note is still in the page. A moment later the browser has dropped the focus.
  useLayoutEffect(
    () => () => {
      handOverFocus();
    },
    [],
  );
  return (
    <div ref={ref} className="layers-note" data-note="">
      {children}
    </div>
  );
}
