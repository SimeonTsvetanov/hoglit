// The question before a book leaves the shelf.
import type { ReactNode } from "react";
import { Alert, closeScreen, type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { carryCover } from "../../../shell/motion/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { coverOnShelf } from "../open-book.ts";
import { startRemoval } from "../removal.ts";
import { useShelfBook } from "../use-shelf.ts";
import { libraryWords } from "../words.ts";

/** Says what goes and what stays. The shelf below tells how that went, and has "Undo". */
export function RemovalAlert({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const book = useShelfBook(context, useBookId());
  if (book === "reading") return null; // for a moment, and a title that flashes by looks like a mistake
  if (book === undefined) {
    return (
      <Alert title={say("more.missing")}>
        <p>{say("more.missingText")}</p>
      </Alert>
    );
  }
  const { id: bookId, title } = book;
  return (
    <Alert
      title={say("removal.question")}
      action={{
        label: say("removal.remove"),
        kind: "danger",
        onClick: () => {
          closeScreen("sheet.book");
          void startRemoval(context, { bookId, title }, () => {
            carryCover("away", () => coverOnShelf(bookId));
          });
        },
      }}
    >
      <p>{fillText(say("removal.text"), { title })}</p>
    </Alert>
  );
}
