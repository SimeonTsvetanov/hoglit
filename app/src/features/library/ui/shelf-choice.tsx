// On which shelf a book stands: three plates in its sheet, of which one holds.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useId } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { beginBook, endBook, forgetWish, wantBook } from "../choose-shelf.ts";
import { planksWords } from "../planks-words.ts";
import { RIBBON } from "./drawings.ts";
import { OwnShelvesRow } from "./own-shelves-row.tsx";
import { Paw } from "./paw.tsx";
import "./shelf-choice.css";

interface ShelfChoiceProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
  readonly onFailure: (failure: Failure | undefined) => void;
}

/** The plates, each with its sign and its words. */
const PLATES = [
  { name: "wanted", sign: <Icon name={RIBBON} />, words: "where.wanted" },
  { name: "started", sign: <Icon name="book" />, words: "where.started" },
  { name: "finished", sign: <Paw />, words: "where.finished" },
] as const;

/** Draws them. A touch on the ribbon that holds takes the wish back; the other two only change to another one. */
export function ShelfChoice({ book, context, onFailure }: ShelfChoiceProps): ReactNode {
  const say = useWords(planksWords);
  const titleId = useId();
  const { id, shelf, isPaper = false } = book;
  const put = async (chosen: (typeof PLATES)[number]["name"]): Promise<void> => {
    if (chosen === shelf) {
      if (chosen === "wanted") onFailure(await forgetWish(context, id));
      return;
    }
    if (chosen === "wanted") onFailure(await wantBook(context, id));
    if (chosen === "started") onFailure(await beginBook(context, book));
    if (chosen === "finished") {
      onFailure(await endBook(context, id));
      openScreen("sheet.finished-book", { bookId: id });
    }
  };
  return (
    <div role="group" className="library-where" aria-labelledby={titleId}>
      <h3 id={titleId}>{say("where.title")}</h3>
      <div className="library-where-plates">
        {PLATES.map(({ name, sign, words }) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === shelf}
            onClick={() => void put(name)}
          >
            {sign}
            {say(words)}
          </button>
        ))}
      </div>
      <p>{say(isPaper ? "where.notePaper" : "where.note")}</p>
      <OwnShelvesRow book={book} context={context} />
    </div>
  );
}
