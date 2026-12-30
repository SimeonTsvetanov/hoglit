// Where the sound is: the chapter, which opens the list of them, the line of the chapter with its times, and what is left of
// the book.
import { type ReactNode, useState } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView } from "../now-listening.ts";
import { useChapterName } from "../use-chapter-name.ts";
import { playerWords } from "../words.ts";
import { writeDuration } from "../write-time.ts";
import { writeClock } from "../../../shell/sound/index.ts";
import { ChapterLine } from "./chapter-line.tsx";
import "./place-line.css";

interface OfListening {
  readonly listening: Listening;
}

/** Shows the place, and lets the listener move it. */
export function PlaceLine({ listening }: OfListening): ReactNode {
  const say = useWords(playerWords);
  const [language] = useLanguage();
  const { chapter, position, speed } = useListeningView(listening);
  const [held, setHeld] = useState<number>();
  const length = chapter.endsAt - chapter.startsAt;
  const passed = Math.min(length, held ?? position - chapter.startsAt);
  const left = listening.opened.recording.seconds - (chapter.startsAt + passed);
  return (
    <div className="player-place">
      {listening.chapters.length > 1 && <ChapterButton listening={listening} />}
      <ChapterLine
        passed={passed}
        length={length}
        inWords={(seconds) => writeDuration(seconds, { language, unitDisplay: "long" })}
        onHold={setHeld}
        onMove={(seconds) => {
          listening.goTo(chapter.startsAt + seconds);
        }}
      />
      <div className="player-times">
        <span>{writeClock(passed)}</span>
        <span>−{writeClock((length - passed) / speed)}</span>
      </div>
      <p className="player-left">
        {fillText(say("left"), {
          time: writeDuration(left / speed, { language, unitDisplay: "short" }),
        })}
      </p>
    </div>
  );
}

/** Says which chapter is heard, and opens the list of them. */
function ChapterButton({ listening }: OfListening): ReactNode {
  const say = useWords(playerWords);
  const { chapter } = useListeningView(listening);
  const nameOf = useChapterName();
  return (
    <button
      type="button"
      className="player-chapter"
      onClick={() => {
        openScreen("sheet.chapters");
      }}
    >
      <Icon name="list" />
      <span className="player-chapter-words">
        <span className="player-chapter-count">
          {fillText(say("chapter.count"), {
            number: String(chapter.number + 1),
            count: String(listening.chapters.length),
          })}
        </span>
        <span className="player-chapter-name" lang={listening.opened.book?.language}>
          {nameOf(chapter)}
        </span>
      </span>
      <Icon name="onward" />
    </button>
  );
}
