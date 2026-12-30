// A finished book among others: only its spine is seen, as on a shelf at home.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { coverField } from "../../../shell/look/index.ts";
import { fullNameOf, type ShelfBook } from "../arrange-shelf.ts";
import { Paw } from "./paw.tsx";
import "./spine.css";

/** Draws it in the colour of the cover that the app would draw. A touch shows what can be done with the book. */
export function Spine({ book }: { readonly book: ShelfBook }): ReactNode {
  const { id, title, language } = book;
  return (
    <li className="library-spine-place" data-book={id}>
      <button
        type="button"
        className={`library-spine drawn-cover--${String(coverField(id))}`}
        aria-haspopup="dialog"
        aria-label={fullNameOf(book)}
        onClick={() => {
          openScreen("sheet.book", { bookId: id });
        }}
      >
        <span className="library-spine-title" lang={language} data-shortened="">
          {title}
        </span>
        <Paw />
      </button>
    </li>
  );
}
