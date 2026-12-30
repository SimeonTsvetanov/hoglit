// The first step: a file of the device, or a book that is on the shelf.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Button, Row, Rows } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { listShelf, type ShelfChoice } from "../open-source.ts";
import { sheetWords } from "../words.ts";

interface ChooseBookProps extends PartProps {
  /** Why the last one could not be opened. */
  readonly failure?: Failure | undefined;
  /** Whether the last one was a recording that cannot be cut. */
  readonly isUncut?: boolean;
  readonly onPick: () => Promise<void>;
  readonly onTake: (bookId: string) => Promise<void>;
}

/** Shows both ways. Without a book on the shelf there is only the first. */
export function ChooseBook({
  context,
  failure,
  isUncut = false,
  onPick,
  onTake,
}: ChooseBookProps): ReactNode {
  const say = useWords(sheetWords);
  const [books, setBooks] = useState<readonly ShelfChoice[]>([]);
  useEffect(() => {
    let isOver = false;
    void listShelf(context).then((found) => {
      if (!isOver) setBooks(found);
    });
    return () => {
      isOver = true;
    };
  }, [context]);
  return (
    <div className="converter">
      <p>{say("choose.text")}</p>
      {failure && <FailureNote failure={failure} />}
      {isUncut && <p role="alert">{say("uncut")}</p>}
      <Button kind="main" onClick={() => void onPick()}>
        {say("choose.file")}
      </Button>
      {books.length > 0 && (
        <section className="converter-shelf">
          <h2>{say("choose.shelf")}</h2>
          <Rows>
            {books.map(({ id, title, authors, medium }) => (
              <Row
                key={id}
                icon={medium === "audio" ? "headphones" : "book"}
                text={title}
                note={authors.length > 0 ? authors.join(", ") : undefined}
                onClick={() => void onTake(id)}
              />
            ))}
          </Rows>
        </section>
      )}
    </div>
  );
}
