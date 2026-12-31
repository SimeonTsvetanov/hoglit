// The three dots of a book: the way to all that can be done with it.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { coverId, placeId } from "../open-book.ts";
import { libraryWords } from "../words.ts";
import "./more-button.css";

interface MoreButtonProps {
  readonly book: ShelfBook;
  /** Whether the cover is a button. Its name then says to a screen reader whose "More" this is. */
  readonly canOpen: boolean;
  /** The shelf of the reader on which this one is. */
  readonly shelfId?: string | undefined;
  /** `true` on a cover, whose picture can have any colour: the dots get a dark ground of their own. */
  readonly isOnCover?: boolean;
}

/** Its holder says where it stands. The sign is small, and what a finger hits is not. */
export function MoreButton({
  book: { id, title },
  canOpen,
  shelfId,
  isOnCover = false,
}: MoreButtonProps): ReactNode {
  const say = useWords(libraryWords);
  return (
    <button
      type="button"
      className={`library-more${isOnCover ? " library-more--on-cover" : ""}`}
      // The book can move while the sheet is open, and there the focus finds its button again (use-screen-focus.ts).
      id={`more-${placeId(id, shelfId)}`}
      // It lies in the corner of a cover, which stays a button all around it.
      data-in-corner=""
      aria-haspopup="dialog"
      aria-label={say("book.more")}
      aria-describedby={canOpen ? coverId(id, shelfId) : undefined}
      aria-description={canOpen ? undefined : title}
      onClick={() => {
        openScreen("sheet.book", { bookId: id });
      }}
    >
      <span className="library-more-sign">
        <Icon name="more" />
      </span>
    </button>
  );
}
