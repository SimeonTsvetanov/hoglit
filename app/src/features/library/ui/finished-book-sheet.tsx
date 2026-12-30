// "Well done, you read it!": the paws, one sentence to remember the book by, and how far the year is.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useEffect, useState } from "react";
import {
  closeScreen,
  FailureNote,
  type PartProps,
  Seeker,
  Sheet,
  useBookId,
} from "../../../shell/layers/index.ts";
import { Button, TextField } from "../../../shell/look/index.ts";
import { useLaterWords, useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { sayOpinion } from "../choose-shelf.ts";
import { tellAsked } from "../finished-now.ts";
import { planksWords } from "../planks-words.ts";
import { useCoverPicture } from "../use-cover-picture.ts";
import { useShelfBook } from "../use-shelf.ts";
import { BookCover } from "./book-cover.tsx";
import { CoverMarks } from "./cover-marks.tsx";
import { GoalLine } from "./goal-line.tsx";
import { MissingBook } from "./missing-book.tsx";
import { Paws } from "./paws.tsx";
import "./finished-book-sheet.css";

/** Room for a sentence, and not for a page: that is what notes are for. */
const LONGEST_SENTENCE = 200;

/** Opens it once its texts and the book are there. */
export function FinishedBookSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const book = useShelfBook(context, useBookId());
  if (words !== "there" || book === "reading") return null;
  return book === undefined ? <MissingBook /> : <Opened book={book} context={context} />;
}

/** What the reader says about a book. Each paw is shown at once and kept right after; the sentence is kept when it is asked for. */
function useOpinion({ id, opinion }: ShelfBook, context: ModuleContext) {
  const [paws, setPaws] = useState(opinion?.paws);
  const [sentence, setSentence] = useState(opinion?.sentence ?? "");
  const [failure, setFailure] = useState<Failure>();
  const keep = async (given = paws): Promise<Failure | undefined> => {
    const refused = await sayOpinion(context, id, { paws: given, sentence });
    setFailure(refused);
    return refused;
  };
  const givePaws = (given: number): void => {
    setPaws(given);
    void keep(given);
  };
  return { paws, sentence, failure, givePaws, setSentence, keep };
}

interface OpenedProps {
  readonly book: ShelfBook;
  readonly context: ModuleContext;
}

function Opened({ book, context }: OpenedProps): ReactNode {
  const say = useWords(planksWords);
  const cover = useCoverPicture(book.cover, context);
  const { id, medium } = book;
  const { paws, sentence, failure, givePaws, setSentence, keep } = useOpinion(book, context);
  useEffect(() => {
    tellAsked(id);
  }, [id]);
  const finish = async (): Promise<void> => {
    if ((await keep()) === undefined) closeScreen("sheet.finished-book");
  };
  return (
    <Sheet title={say(medium === "audio" ? "finished.titleHeard" : "finished.title")} isTall>
      <form
        className="library-finished"
        onSubmit={(event) => {
          event.preventDefault();
          void finish();
        }}
      >
        <div className="library-finished-scene" aria-hidden="true">
          <div className="library-finished-cover">
            <BookCover book={book} {...cover}>
              <CoverMarks book={book} />
            </BookCover>
          </div>
          <Seeker doing="found" lookedFor={id} />
        </div>
        <Paws given={paws} onGive={givePaws} />
        {/* Kept when the reader leaves the field too: who closes the sheet with the X has written it all the same. */}
        <div onBlur={() => void keep()}>
          <TextField
            label={say("finished.sentence")}
            example={say("finished.example")}
            written={sentence}
            onWrite={setSentence}
            longest={LONGEST_SENTENCE}
            enter="done"
          />
        </div>
        {failure && <FailureNote failure={failure} />}
        <Button kind="main" onClick={() => void finish()}>
          {say("finished.done")}
        </Button>
        <GoalLine context={context} />
      </form>
    </Sheet>
  );
}
