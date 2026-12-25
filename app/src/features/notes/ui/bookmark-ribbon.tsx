// The ribbon that hangs into a page with a bookmark while no bars are shown.
import type { ReactNode } from "react";
import { type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { RIBBON } from "../drawings.ts";
import { bookmarkOn } from "../make-note.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import "./bookmark.css";

/** The part for the slot `reader.sign`. */
export function BookmarkRibbon({ context }: PartProps): ReactNode {
  const say = useWords(notesWords);
  const book = useOpenBook(useBookId());
  const { notes } = useNotes(context);
  if (book === undefined || bookmarkOn(book, notes) === undefined) return null;
  return (
    <span className="notes-ribbon" role="img" aria-label={say("bookmark")}>
      <Icon name={RIBBON} />
    </span>
  );
}
