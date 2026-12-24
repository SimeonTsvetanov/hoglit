// The two bars that a tap in the middle of the page lays over the text.
import type { Outline, TurnWay } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import type { ReactNode } from "react";
import { layersWords, type ScreenName, useHasScreen } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { Position } from "../describe-position.ts";
import { readerWords } from "../words.ts";
import { ChapterLine } from "./chapter-line.tsx";
import "./bars.css";

interface UpperBarProps {
  readonly book: Book | undefined;
  readonly chapterTitle: string | undefined;
  readonly onClose: () => void;
}

/** Draws the bar above: what is being read, and the way out. */
export function UpperBar({ book, chapterTitle, onClose }: UpperBarProps): ReactNode {
  const say = useWords(layersWords);
  return (
    <div className="reader-bar reader-bar--upper">
      <div className="reader-bar-names" lang={book?.language}>
        {/* The heading of the screen has said it already. */}
        <p className="reader-bar-title" aria-hidden="true">
          {book?.title}
        </p>
        {chapterTitle !== undefined && chapterTitle !== "" && <p>{chapterTitle}</p>}
      </div>
      <IconButton icon="close" label={say("close")} onClick={onClose} />
    </div>
  );
}

interface LowerBarProps {
  readonly outline: Outline | undefined;
  readonly position: Position | undefined;
  readonly onTurn: (way: TurnWay) => void;
  readonly onOpen: (sheet: ScreenName) => void;
}

/**
 * Draws the bar below: where the page lies in the book, the sheets, and two buttons that turn the page for whoever cannot tap
 * at its edge. Only what acts is shown (wave 1, answer 6).
 */
export function LowerBar({ outline, position, onTurn, onOpen }: LowerBarProps): ReactNode {
  const say = useWords(readerWords);
  const sayPercent = useSayPercent();
  const hasText = useHasScreen("sheet.text");
  const percent = position?.percent;
  return (
    <div className="reader-bar reader-bar--lower">
      {percent !== undefined && <ChapterLine outline={outline} percent={percent} />}
      {/* A screen reader hears that a button has turned the page. */}
      <p className="reader-heard" role="status">
        {percent !== undefined && sayPercent(percent)}
      </p>
      <div className="reader-bar-buttons">
        <Button
          onClick={() => {
            onOpen("sheet.contents");
          }}
        >
          {say("contents")}
        </Button>
        {hasText && (
          <Button
            onClick={() => {
              onOpen("sheet.text");
            }}
          >
            {say("text")}
          </Button>
        )}
      </div>
      <div className="reader-bar-buttons">
        <Button
          onClick={() => {
            onTurn("back");
          }}
        >
          {say("previousPage")}
        </Button>
        <Button
          onClick={() => {
            onTurn("forward");
          }}
        >
          {say("nextPage")}
        </Button>
      </div>
    </div>
  );
}
