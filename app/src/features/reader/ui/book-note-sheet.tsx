// The sheet of a note of the book: its words over the page, and the way to the place where it stands.
import type { ReactNode } from "react";
import { closeScreen, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { Row, Rows } from "../../../shell/look/index.ts";
import { useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { shownNote } from "../follow-link.ts";
import { readerWords } from "../words.ts";
import "./book-note-sheet.css";

/** Shows the note that was tapped last. After a new start none is known, and the sheet says how to get it back. */
export function BookNoteSheet(): ReactNode {
  const say = useWords(readerWords);
  const bookId = useBookId();
  const page = useOpenBook(bookId);
  const note = shownNote();
  if (note === undefined || note.bookId !== bookId) {
    return (
      <Sheet title={say("bookNote.title")} isToRead>
        <p>{say("bookNote.gone")}</p>
      </Sheet>
    );
  }
  const { words, language, place } = note;
  return (
    <Sheet title={say("bookNote.title")}>
      <div className="reader-book-note">
        <p lang={language === "" ? undefined : language}>{words}</p>
        {page && (
          <Rows>
            <Row
              icon="book"
              text={say("bookNote.go")}
              onClick={() => {
                closeScreen("sheet.book-note");
                page.goTo(place);
              }}
            />
          </Rows>
        )}
      </div>
    </Sheet>
  );
}
