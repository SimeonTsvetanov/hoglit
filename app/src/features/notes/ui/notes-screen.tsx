// All notes of the reader, each book with its own, and on a second tab the words that were looked up.
import type { KeptNote } from "@app/core/notes";
import { type ReactNode, useState } from "react";
import {
  FailureNote,
  type PartProps,
  Screen,
  SlotParts,
  useHasPart,
} from "../../../shell/layers/index.ts";
import { Section, Segments } from "../../../shell/look/index.ts";
import { type KnownBooks, useKnownBooks } from "../../../shell/reading/index.ts";
import { useSayCount, useWords } from "../../../shell/words/index.ts";
import { groupNotes, type NotesGroup } from "../noted-books.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import { EmptyNotes } from "./empty-notes.tsx";
import { NotesList } from "./notes-list.tsx";
import { SaveNotes } from "./save-notes.tsx";
import "./notes-screen.css";

type Tab = "notes" | "words";

/** Which tab was open last: whoever comes back from a place in a book finds the list again from which they went there. */
let lastTab: Tab = "notes";

/** Shows them, and beside them the words that were looked up, when a module has those (slot `notes.words`). */
export function NotesScreen({ context }: PartProps): ReactNode {
  const say = useWords(notesWords);
  const hasWords = useHasPart("notes.words");
  const [tab, setTab] = useState(lastTab);
  const { state, notes, removed, failure } = useNotes(context);
  const known = useKnownBooks(context);
  if (state === "reading" || known === undefined) return null; // for a moment
  // With those that can still come back, or a book would go away together with its last note and the "Undo" in its place.
  const shown = groupNotes([...notes, ...removed.values()], known);
  const isEmpty = shown.length === 0;
  const showsWords = hasWords && tab === "words";
  return (
    <Screen title={say("title")} isToRead={!hasWords && isEmpty && failure === undefined}>
      <div className="notes-screen">
        {hasWords && (
          <Segments<Tab>
            label={say("tabs")}
            choices={[
              { value: "notes", text: say("title") },
              { value: "words", text: say("words") },
            ]}
            chosen={tab}
            onChoose={(next) => {
              lastTab = next;
              setTab(next);
            }}
          />
        )}
        {showsWords ? (
          <SlotParts slot="notes.words" />
        ) : (
          <>
            {failure && <FailureNote failure={failure} />}
            {isEmpty && state === "read" && <EmptyNotes />}
            <AllNotes context={context} notes={notes} shown={shown} known={known} />
          </>
        )}
      </div>
    </Screen>
  );
}

interface AllNotesProps extends PartProps {
  readonly notes: readonly KeptNote[];
  /** With those that were just removed. */
  readonly shown: readonly NotesGroup[];
  readonly known: KnownBooks;
}

/** The book with the latest note comes first. */
function AllNotes({ context, notes, shown, known }: AllNotesProps): ReactNode {
  const say = useWords(notesWords);
  const sayCount = useSayCount(notesWords);
  return (
    <>
      {notes.length > 0 && (
        <div className="notes-head">
          <p>{sayCount("count", notes.length)}</p>
          <SaveNotes context={context} groups={groupNotes(notes, known)} known={known} />
        </div>
      )}
      {shown.map(({ bookId, book }) => (
        <Section key={bookId} title={book?.title ?? say("noBook")}>
          {book?.isOnShelf === false && <p className="notes-off-shelf">{say("offShelf")}</p>}
          <NotesList context={context} bookId={bookId} notes={notes} known={known} />
        </Section>
      ))}
    </>
  );
}
