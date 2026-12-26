// The row "Read aloud" behind the three dots of the reader.
import type { ReactNode } from "react";
import { closeScreen, type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { Row } from "../../../shell/look/index.ts";
import { hasNoWords, useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { startAloud } from "../now-aloud.ts";
import { readaloudWords } from "../words.ts";

/** The part for the slot `reader.row`. It is missing until the text of the book was counted, and while a voice reads already. */
export function StartRow({ context }: PartProps): ReactNode {
  const say = useWords(readaloudWords);
  const book = useOpenBook(useBookId());
  if (book?.outline === undefined || book.isReadAloud || hasNoWords(book)) return null;
  return (
    <Row
      icon="voices"
      text={say("start")}
      note={say("start.note")}
      onClick={() => {
        closeScreen("sheet.more");
        void startAloud(context, book.bookId);
      }}
    />
  );
}
