// The quiet line about a new version of the app.
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import type { NewVersion } from "../app-versions.ts";
import { layersWords } from "../words.ts";
import { QuietNote, type NotePlace } from "./quiet-note.tsx";

interface NewVersionNoteProps extends NotePlace {
  readonly newVersion: NewVersion;
  /** Whether a book is open. Nothing is said over it; the line comes when it closes. */
  readonly isReading: boolean;
}

/** Says that a new version is ready, until the reader takes it or closes the app, which brings it too. */
export function NewVersionNote({
  newVersion,
  isReading,
  ...place
}: NewVersionNoteProps): ReactNode {
  const say = useWords(layersWords);
  const waiting = useSyncExternalStore(newVersion.subscribe, newVersion.waiting);
  // The version and not a yes or no: another one can take its place before the page is loaded again, and nobody has asked
  // for that one.
  const [tapped, setTapped] = useState<object>();
  return (
    <QuietNote {...place} isShown={waiting !== undefined && !isReading}>
      <div className="layers-note-line">
        <p>{say("newVersion")}</p>
        <Button
          onClick={() => {
            setTapped(waiting);
            newVersion.use();
          }}
        >
          {/* Because Chromium takes a second for the change, and at times half a minute. */}
          {say(tapped === waiting ? "loading" : "useNewVersion")}
        </Button>
      </div>
    </QuietNote>
  );
}
