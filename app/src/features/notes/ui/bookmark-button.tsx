// The ribbon in the bar above the page: one press marks the page, the next one takes the mark away.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { RIBBON } from "../drawings.ts";
import { bookmarkOf, bookmarkOn } from "../make-note.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import "./bookmark.css";

/** The part for the slot `reader.button`. */
export function BookmarkButton({ context }: PartProps): ReactNode {
  const say = useWords(notesWords);
  const book = useOpenBook(useBookId());
  const { store, notes } = useNotes(context);
  const [failure, setFailure] = useState<Failure>();
  if (book === undefined) return null;
  const bookmark = bookmarkOn(book, notes);
  const label = say(bookmark ? "bookmark.remove" : "bookmark.add");
  const toggle = async (): Promise<void> => {
    if (bookmark) {
      setFailure(await store.remove(bookmark.id));
      return;
    }
    const kept = await store.add(bookmarkOf(book));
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
