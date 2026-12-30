// What the reader has said of a finished book, in its sheet: the paws, the sentence, and the way to say something else.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { planksWords } from "../planks-words.ts";
import { Paws } from "./paws.tsx";
import "./opinion-line.css";

/** Draws it. A book of which nothing was said has only the question. */
export function OpinionLine({ book: { id, opinion } }: { readonly book: ShelfBook }): ReactNode {
  const say = useWords(planksWords);
  return (
    <div className="library-opinion">
      {opinion?.paws !== undefined && <Paws given={opinion.paws} />}
      {opinion?.sentence !== undefined && <blockquote>{opinion.sentence}</blockquote>}
      <Button
        onClick={() => {
          openScreen("sheet.finished-book", { bookId: id });
        }}
      >
        {say(opinion === undefined ? "opinion.open" : "opinion.change")}
      </Button>
    </div>
  );
}
