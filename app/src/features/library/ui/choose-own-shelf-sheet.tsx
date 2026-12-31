// On which shelves of the reader a book stands. First of all the way to a new one, and below it those that are there.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useLaterWords, useSayCount, useWords } from "../../../shell/words/index.ts";
import type { FilledShelf, ShelfBook } from "../arrange-shelf.ts";
import { makeOwnShelf, putOnOwnShelf, takeFromOwnShelf } from "../own-shelves.ts";
import { planksWords } from "../planks-words.ts";
import { useOwnShelves, useShelfBook } from "../use-shelf.ts";
import { ChoiceRow, ChoiceRows } from "./choice-row.tsx";
import { CoverStack } from "./mini-cover.tsx";
import { MissingBook } from "./missing-book.tsx";
import { NameForm } from "./name-form.tsx";
import "./choice-row.css";
import "./own-shelves.css";

/** Opens it once its texts, the book and the shelves are there. */
export function ChooseOwnShelfSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const book = useShelfBook(context, useBookId());
  const shelves = useOwnShelves(context);
  if (words !== "there" || book === "reading") return null;
  if (book === undefined || shelves === undefined) return <MissingBook />;
  return <Opened book={book} shelves={shelves} context={context} />;
}

interface OpenedProps {
  readonly book: ShelfBook;
  readonly shelves: readonly FilledShelf[];
  readonly context: ModuleContext;
}

function Opened({ book, shelves, context }: OpenedProps): ReactNode {
  const say = useWords(planksWords);
  const [failure, setFailure] = useState<Failure>();
  // The shelf that was made here just now.
  const [madeId, setMadeId] = useState<string>();
  const make = async (name: string): Promise<boolean> => {
    const made = await makeOwnShelf(context, name, book.id);
    setFailure(made.ok ? undefined : made.error);
    if (made.ok) setMadeId(made.value.shelfId);
    return made.ok;
  };
  const made = shelves.find(({ id }) => id === madeId);
  return (
    <Sheet title={say("own.title")} isTall>
      <div className="library-own">
        <p>{fillText(say("own.question"), { title: book.title })}</p>
        {failure && <FailureNote failure={failure} />}
        <NewShelf isFirst={shelves.length === 0} onMake={make} />
        {shelves.length > 0 && (
          <ChoiceRows label={say("own.title")}>
            {shelves.map((shelf) => (
              <ShelfRow
                key={shelf.id}
                {...{ shelf, book, context }}
                isFresh={shelf.id === madeId}
                onFailure={setFailure}
              />
            ))}
          </ChoiceRows>
        )}
        <p role="status" className="library-unseen">
          {made && fillText(say("own.made"), { title: book.title, name: made.name })}
        </p>
      </div>
    </Sheet>
  );
}

interface NewShelfProps {
  /** Nobody has made a shelf yet: the field is there at once, because there is nothing else to do here. */
  readonly isFirst: boolean;
  /** Returns whether the shelf is there now. */
  readonly onMake: (name: string) => Promise<boolean>;
}

/** The button for a new shelf, and in its place the field for the name. */
function NewShelf({ isFirst, onMake }: NewShelfProps): ReactNode {
  const say = useWords(planksWords);
  const [isAsked, setIsAsked] = useState(false);
  if (isAsked || isFirst) {
    return (
      <NameForm
        keepText={say("own.make")}
        startsHere={isAsked}
        onKeep={async (name) => {
          if (await onMake(name)) setIsAsked(false);
        }}
      />
    );
  }
  return (
    <button
      type="button"
      className="library-own-row"
      onClick={() => {
        setIsAsked(true);
      }}
    >
      <span className="library-own-sign library-own-sign--main">
        <Icon name="add" />
      </span>
      <span className="library-choice-words">{say("own.new")}</span>
    </button>
  );
}

interface ShelfRowProps extends Pick<OpenedProps, "book" | "context"> {
  readonly shelf: FilledShelf;
  readonly isFresh: boolean;
  readonly onFailure: (failure: Failure | undefined) => void;
}

/** One shelf. A touch puts the book there, and the next one takes it out. */
function ShelfRow({ shelf, book, context, isFresh, onFailure }: ShelfRowProps): ReactNode {
  const say = useWords(planksWords);
  const sayCount = useSayCount(planksWords);
  const { id, name, books } = shelf;
  const change = async (isChosen: boolean): Promise<void> => {
    const put = isChosen ? putOnOwnShelf : takeFromOwnShelf;
    onFailure(await put(context, id, book.id));
  };
  return (
    <li>
      <ChoiceRow
        lead={<CoverStack books={books} context={context} />}
        text={name}
        note={books.length === 0 ? say("own.empty") : sayCount("own.count", books.length)}
        isChosen={books.some((one) => one.id === book.id)}
        isFresh={isFresh}
        onChange={(isChosen) => void change(isChosen)}
      />
    </li>
  );
}
