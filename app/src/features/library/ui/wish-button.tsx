// The ribbon in the corner of a cover: one touch, and the book is among those that the reader wants to read.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useRef } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { coverId } from "../open-book.ts";
import { libraryWords } from "../words.ts";
import { RIBBON } from "./drawings.ts";
import "./wish-button.css";

const wishId = (bookId: string): string => `wish-${bookId}`;

/** What keeps a wish comes with the first touch, because the shelf is on the first screen. */
async function changeWish(
  context: ModuleContext,
  { id, shelf }: ShelfBook,
): Promise<Failure | undefined> {
  const [{ forgetWish, wantBook }, { flyCover }] = await Promise.all([
    import("../choose-shelf.ts"),
    import("../fly-cover.ts"),
  ]);
  return flyCover(id, () => (shelf === "wanted" ? forgetWish(context, id) : wantBook(context, id)));
}

interface WishButtonProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
  /** Hears why the wish was not kept. */
  readonly onFailure: (failure: Failure | undefined) => void;
}

/** Full when the book is wanted, empty when it is not. */
export function WishButton({ book, context, onFailure }: WishButtonProps): ReactNode {
  const say = useWords(libraryWords);
  const isBusy = useRef(false);
  const press = async (): Promise<void> => {
    if (isBusy.current) return; // the second touch of a quick finger would take the wish back
    isBusy.current = true;
    onFailure(await changeWish(context, book));
    isBusy.current = false;
    // The book stands on another shelf now, and the button that had the focus is gone with its old place.
    if (document.activeElement === document.body) {
      document.getElementById(wishId(book.id))?.focus({ preventScroll: true });
    }
  };
  return (
    <button
      type="button"
      className="library-wish"
      id={wishId(book.id)}
      data-in-corner=""
      aria-pressed={book.shelf === "wanted"}
      aria-label={say("wish.want")}
      aria-describedby={coverId(book.id)}
      onClick={() => void press()}
    >
      <span className="library-wish-sign">
        <Icon name={RIBBON} />
      </span>
    </button>
  );
}
