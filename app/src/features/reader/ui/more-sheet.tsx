// Everything else that can be done with the open book: a row for each screen that this build has.
import type { ReactNode } from "react";
import {
  closeScreen,
  openScreen,
  type PartProps,
  type ScreenName,
  Sheet,
  SlotParts,
  useBookId,
  useHasScreen,
} from "../../../shell/layers/index.ts";
import { type IconName, Row, Rows } from "../../../shell/look/index.ts";
import { hasNoWords, useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { useBook } from "../use-book.ts";
import { readerWords } from "../words.ts";

/** A magnifying glass, on the sheet of `Icon`. */
const SEARCH = "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3L20.5 20.5";

/** The rows in their order. A module that brings another screen for the open book gets a line here. */
const ROWS = [
  { screen: "sheet.search", icon: SEARCH, words: "more.search" },
  { screen: "sheet.notes", icon: "notes", words: "more.notes" },
  { screen: "sheet.contents", icon: "list", words: "more.contents" },
  { screen: "sheet.book", icon: "info", words: "more.about" },
] as const satisfies readonly {
  readonly screen: ScreenName;
  readonly icon: IconName;
  readonly words: string;
}[];

/** Shows them. The sheet closes before the next one opens, so Back leads to the page. */
export function MoreSheet({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const bookId = useBookId();
  const book = useBook(context, bookId);
  const page = useOpenBook(bookId);
  const rows = ROWS.filter(({ screen }) => screen !== "sheet.search" || !page || !hasNoWords(page));
  return (
    <Sheet title={book?.title ?? say("more.title")}>
      <Rows>
        <SlotParts slot="reader.row" />
        {rows.map((row) => (
          <WayOn key={row.screen} {...row} bookId={bookId} />
        ))}
      </Rows>
    </Sheet>
  );
}

interface WayOnProps {
  readonly screen: ScreenName;
  readonly icon: IconName;
  readonly words: (typeof ROWS)[number]["words"];
  readonly bookId: string | undefined;
}

function WayOn({ screen, icon, words, bookId }: WayOnProps): ReactNode {
  const say = useWords(readerWords);
  if (!useHasScreen(screen)) return null;
  return (
    <Row
      icon={icon}
      text={say(words)}
      onClick={() => {
        closeScreen("sheet.more");
        openScreen(screen, { bookId });
      }}
    />
  );
}
