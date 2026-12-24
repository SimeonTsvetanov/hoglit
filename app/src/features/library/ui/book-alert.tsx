// What can be done with a book besides reading it: opened with "More" below its cover.
import type { ReactNode } from "react";
import { Alert, type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { startRemoval } from "../removal.ts";
import { useKeptBook } from "../use-kept-book.ts";
import { libraryWords } from "../words.ts";

/** Names the book and offers to remove it. The shelf below tells how that went, and has "Undo". */
export function BookAlert({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const bookId = useBookId();
  const book = useKeptBook(context, bookId);
  if (book === "reading") return null; // for a moment, and a title that flashes by looks like a mistake
  if (bookId === undefined || book === undefined) {
    return (
      <Alert title={say("more.missing")}>
        <p>{say("more.missingText")}</p>
      </Alert>
    );
  }
  const { title } = book;
  return (
    <Alert
      title={title}
      action={{
        label: say("more.remove"),
        onClick: () => void startRemoval(context, { bookId, title }),
      }}
    >
      <p>{say("more.text")}</p>
    </Alert>
  );
}
