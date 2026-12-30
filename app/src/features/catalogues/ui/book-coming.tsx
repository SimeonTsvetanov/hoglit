// A free book on its way: the hedgehog brings it, and when it is on the shelf, it can be opened from here.
import { type ReactNode, useState } from "react";
import { closeScreen, openScreen, WorkScene } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { FreeBook } from "../free-book.ts";
import type { Way } from "../use-fetching.ts";
import { freeWords } from "../words.ts";

interface BookComingProps {
  readonly book: FreeBook;
  readonly way: Exclude<Way, { readonly at: "there" }>;
  readonly onStop: () => void;
  /** Goes back to the lists. */
  readonly onMore: () => void;
}

/** Shows the scene from the first moment to the last, so that the hedgehog can hold up the book. */
export function BookComing({ book, way, onStop, onMore }: BookComingProps): ReactNode {
  const say = useWords(freeWords);
  const [isShown, setIsShown] = useState(false);
  const isHere = way.at === "here";
  const part = isHere ? 1 : way.part;
  return (
    <div className="catalogue-coming">
      <div className="catalogue-scene">
        <WorkScene
          part={part}
          isDone={isHere}
          book={{ title: book.title, cover: undefined }}
          askToWait={say("wait")}
          onShown={() => {
            setIsShown(true);
          }}
        />
      </div>
      {/* Always there: a screen reader only speaks of what changes in a place that it knows already. */}
      <div role="status" className="catalogue-status" data-over={isHere && isShown}>
        {isHere && isShown ? (
          <h2>{say(way.isNew ? "here" : "here.already")}</h2>
        ) : (
          <HowFar part={part} />
        )}
      </div>
      {isHere && isShown ? (
        <div className="catalogue-act">
          <Button
            kind="main"
            onClick={() => {
              openIt(book, way.bookId);
            }}
          >
            {say(book.medium === "text" ? "read" : "listen")}
          </Button>
          <Button onClick={onMore}>{say("more")}</Button>
        </div>
      ) : (
        <Button onClick={onStop}>{say("stop")}</Button>
      )}
    </div>
  );
}

/** Both screens go, so that Back leads from the book to the shelf on which it stands. */
function openIt({ medium }: FreeBook, bookId: string): void {
  closeScreen("sheet.free-book");
  closeScreen("main.free-books");
  openScreen(medium === "text" ? "full.reader" : "full.player", { bookId });
}

/** In steps of ten, or a screen reader would speak without an end. */
function HowFar({ part }: { readonly part: number }): ReactNode {
  const say = useWords(freeWords);
  const sayPercent = useSayPercent();
  const tens = Math.floor(part * 10) * 10;
  if (tens === 0) return <p>{say("coming")}</p>;
  return <p>{fillText(say("coming.percent"), { percent: sayPercent(tens) })}</p>;
}
