// The books that the reader wants to read, in their own order, and the place to write down one of paper.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button, IconButton, TextField } from "../../../shell/look/index.ts";
import { fillText, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { type ShelfBook, sortIntoShelves } from "../arrange-shelf.ts";
import { addPaperBook, forgetWish, orderWishes } from "../choose-shelf.ts";
import { planksWords } from "../planks-words.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { useShelf } from "../use-shelf.ts";
import { BookCover } from "./book-cover.tsx";
import { DOWN, UP } from "./drawings.ts";
import "./wishes-sheet.css";

const LONGEST_TITLE = 200;

/** Opens it once its texts and the shelf are there. */
export function WishesSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const view = useShelf(context);
  if (words !== "there" || view.state === "reading") return null;
  const wishes = view.state === "read" ? sortIntoShelves(view.shelf.others).wanted : [];
  return <Opened context={context} wishes={wishes} />;
}

interface OpenedProps {
  readonly context: ModuleContext;
  readonly wishes: readonly ShelfBook[];
}

function Opened({ context, wishes }: OpenedProps): ReactNode {
  const say = useWords(planksWords);
  const [failure, setFailure] = useState<Failure>();
  return (
    <Sheet title={say("wishes.title")} isTall>
      <div className="library-wishes">
        <p>{say(wishes.length === 0 ? "wishes.empty" : "wishes.lead")}</p>
        {failure && <FailureNote failure={failure} />}
        {wishes.length > 0 && (
          <ol>
            {wishes.map((book, index) => (
              <WishLine
                key={book.id}
                book={book}
                context={context}
                isFirst={index === 0}
                isLast={index === wishes.length - 1}
                onMove={async (by) => {
                  setFailure(
                    await orderWishes(context, wishes, { bookId: book.id, to: index + by }),
                  );
                }}
                onDrop={async () => {
                  setFailure(await forgetWish(context, book.id));
                }}
              />
            ))}
          </ol>
        )}
        <PaperForm context={context} />
      </div>
    </Sheet>
  );
}

interface WishLineProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  /** Moves it by one place: -1 is up. */
  readonly onMove: (by: -1 | 1) => Promise<void>;
  readonly onDrop: () => Promise<void>;
}

function WishLine({ book, context, isFirst, isLast, onMove, onDrop }: WishLineProps): ReactNode {
  const say = useWords(planksWords);
  const cover = useCoverPicture(book.cover, context);
  const { title, authors, language, isPaper = false } = book;
  const sayOf = (key: "wishes.up" | "wishes.down" | "wishes.drop"): string =>
    fillText(say(key), { title });
  return (
    <li className="library-wish-line">
      <div className="library-wish-cover" aria-hidden="true">
        <BookCover book={book} {...cover} />
      </div>
      <div className="library-wish-words">
        {isFirst && <strong>{say("wishes.next")}</strong>}
        <span lang={language}>{title}</span>
        <small>{isPaper ? say("wishes.isPaper") : authors.join(", ")}</small>
      </div>
      <div className="library-wish-ways">
        {/* `aria-disabled` and not `disabled`: the button that has moved a book to the end keeps the focus. */}
        <IconButton
          icon={UP}
          isBare
          label={sayOf("wishes.up")}
          aria-disabled={isFirst}
          onClick={() => {
            if (!isFirst) void onMove(-1);
          }}
        />
        <IconButton
          icon={DOWN}
          isBare
          label={sayOf("wishes.down")}
          aria-disabled={isLast}
          onClick={() => {
            if (!isLast) void onMove(1);
          }}
        />
        <IconButton
          icon="close"
          isBare
          label={sayOf("wishes.drop")}
          onClick={() => void onDrop()}
        />
      </div>
    </li>
  );
}

/** A title, and the book stands among the wishes. */
function PaperForm({ context }: { readonly context: ModuleContext }): ReactNode {
  const say = useWords(planksWords);
  const [title, setTitle] = useState("");
  const [failure, setFailure] = useState<Failure>();
  const add = async (): Promise<void> => {
    if (title.trim() === "") return;
    const added = await addPaperBook(context, title);
    setFailure(added.ok ? undefined : added.error);
    if (added.ok) setTitle("");
  };
  return (
    <form
      className="library-paper-form"
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <TextField
        label={say("paper.label")}
        hint={say("paper.hint")}
        example={say("paper.example")}
        written={title}
        onWrite={setTitle}
        longest={LONGEST_TITLE}
        enter="done"
      />
      {failure && <FailureNote failure={failure} />}
      <Button kind="main" disabled={title.trim() === ""} onClick={() => void add()}>
        {say("paper.add")}
      </Button>
    </form>
  );
}
