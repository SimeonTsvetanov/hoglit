// The shell notes, above the pages: what went wrong while no screen was waiting, a book that did not open, a new version of
// the app. A note of a reader is something else: it belongs to a book.
import type { Failure } from "@app/core/contracts";
import type { ReactNode } from "react";
import { closeBookNote, useOpenScreens } from "../address.ts";
import type { NewVersion } from "../app-versions.ts";
import { BackgroundFailures } from "./background-failures.tsx";
import { HeldBackNote } from "./held-back-note.tsx";
import { MissingBookNote } from "./missing-book-note.tsx";
import { NewVersionNote } from "./new-version-note.tsx";
import type { NotePlace } from "./quiet-note.tsx";

interface ShellNotesProps extends NotePlace {
  readonly failures: readonly Failure[];
  readonly newVersion: NewVersion;
  /** Whether a book is open, on one page or on two. */
  readonly isReading: boolean;
}

/** Draws the shell notes, the most urgent one uppermost. The screens below make room for them. */
export function ShellNotes({
  failures,
  newVersion,
  isReading,
  ...place
}: ShellNotesProps): ReactNode {
  const { isBookMissing, heldBack } = useOpenScreens();
  return (
    <>
      <BackgroundFailures {...place} failures={failures} />
      <MissingBookNote {...place} isShown={isBookMissing} onClose={closeBookNote} />
      <HeldBackNote {...place} heldBack={heldBack} onClose={closeBookNote} />
      <NewVersionNote {...place} newVersion={newVersion} isReading={isReading} />
    </>
  );
}
