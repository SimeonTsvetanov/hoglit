// The round button with the ribbon: one press sets a bookmark, the next one takes it away.
import type { Failure } from "@app/core/contracts";
import type { KeptNote } from "@app/core/notes";
import { type ReactNode, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { RIBBON } from "../drawings.ts";
import type { NewNote, NotesStore } from "../notes-store.ts";
import { notesWords } from "../words.ts";
import "./bookmark.css";

interface RibbonButtonProps {
  readonly store: NotesStore;
  /** The one that is here already. */
  readonly bookmark: KeptNote | undefined;
  /** Makes one for this place. */
  readonly make: () => NewNote;
}

/** Draws it, filled where there is a bookmark. */
export function RibbonButton({ store, bookmark, make }: RibbonButtonProps): ReactNode {
  const say = useWords(notesWords);
  const [failure, setFailure] = useState<Failure>();
  const label = say(bookmark ? "bookmark.remove" : "bookmark.add");
  const toggle = async (): Promise<void> => {
    if (bookmark) {
      setFailure(await store.remove(bookmark.id));
      return;
    }
    const kept = await store.add(make());
    setFailure(kept.ok ? undefined : kept.error);
  };
  return (
    <>
      <button
        type="button"
        className="icon-button notes-bookmark"
        data-is-set={bookmark !== undefined}
        aria-label={label}
        title={label}
        onClick={() => void toggle()}
      >
        <Icon name={RIBBON} />
      </button>
      {failure && (
        <div className="notes-bookmark-failure">
          <FailureNote failure={failure} />
        </div>
      )}
    </>
  );
}
