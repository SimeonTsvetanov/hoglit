// All books of the reader, to choose those that stand on one shelf of theirs.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { fillText, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { type FilledShelf, listBooks, type ShelfBook } from "../arrange-shelf.ts";
import { putOnOwnShelf, takeFromOwnShelf } from "../own-shelves.ts";
import { planksWords } from "../planks-words.ts";
import type { ShelfView } from "../shelf-store.ts";
import { useGrowingCount } from "../use-growing-count.ts";
import { FEWEST_TO_SEARCH } from "../use-search.ts";
import { useShelf } from "../use-shelf.ts";
import { ChoiceRow, ChoiceRows } from "./choice-row.tsx";
import { MiniCover } from "./mini-cover.tsx";
import { MissingOwnShelf } from "./missing-own-shelf.tsx";
import { ShelfSearchField } from "./shelf-search-field.tsx";
import "./own-shelves.css";

type ReadView = Extract<ShelfView, { readonly state: "read" }>;

/** Opens it once its texts and the shelf are there. */
export function FillOwnShelfSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const shelfId = useBookId();
  const view = useShelf(context);
  if (words !== "there" || view.state === "reading") return null;
  const shelf =
    view.state === "read" ? view.shelf.ownShelves.find(({ id }) => id === shelfId) : undefined;
  if (view.state !== "read" || shelf === undefined) return <MissingOwnShelf />;
  return <Opened {...{ view, shelf, context }} />;
}

interface OpenedProps {
  readonly view: ReadView;
  readonly shelf: FilledShelf;
  readonly context: ModuleContext;
}

function Opened({ view, shelf, context }: OpenedProps): ReactNode {
  const say = useWords(planksWords);
  const [typed, setTyped] = useState("");
  const [failure, setFailure] = useState<Failure>();
  const books = listBooks(view.shelf);
  const isAsking = typed.trim() !== "";
  const fitting = new Set(isAsking ? view.find(typed).map(({ id }) => id) : []);
  const shown = isAsking ? books.filter(({ id }) => fitting.has(id)) : books;
  const count = useGrowingCount(shown.length);
  const chosen = new Set(shelf.books.map(({ id }) => id));
  const change = async ({ id }: ShelfBook, isChosen: boolean): Promise<void> => {
    const put = isChosen ? putOnOwnShelf : takeFromOwnShelf;
    setFailure(await put(context, shelf.id, id));
  };
  return (
    <Sheet title={fillText(say("own.fillTitle"), { name: shelf.name })} isTall keepsHeight>
      <div className="library-own">
        {books.length >= FEWEST_TO_SEARCH && (
          <ShelfSearchField
            typed={typed}
            onType={setTyped}
            found={isAsking ? shown.length : undefined}
          />
        )}
        {failure && <FailureNote failure={failure} />}
        <ChoiceRows label={shelf.name}>
          {shown.slice(0, count).map((book) => (
            <li key={book.id}>
              <ChoiceRow
                lead={<MiniCover book={book} context={context} />}
                text={book.title}
                language={book.language}
                note={book.authors.join(", ")}
                isChosen={chosen.has(book.id)}
                onChange={(isChosen) => void change(book, isChosen)}
              />
            </li>
          ))}
        </ChoiceRows>
      </div>
    </Sheet>
  );
}
