// The way from the sheet of a book to the shelves of the reader, with the names of those on which it stands.
import type { ModuleContext } from "@app/core/contracts";
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { planksWords } from "../planks-words.ts";
import { useOwnShelves } from "../use-shelf.ts";
import "./choice-row.css";
import "./own-shelves.css";

interface OwnShelvesRowProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
}

/** Draws it as wide as the plates above it (shelf-choice.tsx). */
export function OwnShelvesRow({ book, context }: OwnShelvesRowProps): ReactNode {
  const say = useWords(planksWords);
  const names = (useOwnShelves(context) ?? [])
    .filter(({ books }) => books.some(({ id }) => id === book.id))
    .map(({ name }) => name);
  return (
    <button
      type="button"
      className="library-own-row"
      aria-haspopup="dialog"
      data-chosen={names.length > 0}
      onClick={() => {
        openScreen("sheet.choose-own-shelf", { bookId: book.id });
      }}
    >
      <span className="library-own-sign">
        <Icon name="shelf" />
      </span>
      <span className="library-choice-words">
        <span>{say("own.title")}</span>
        <small>{names.length > 0 ? names.join(", ") : say("own.lead")}</small>
      </span>
      <Icon name="onward" />
    </button>
  );
}
