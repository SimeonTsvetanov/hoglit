// The chapters of the open recording with their lengths, and the way to each.
import { type ReactNode, type Ref, useEffect, useRef } from "react";
import { closeScreen, Sheet } from "../../../shell/layers/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView, useOpenRecording } from "../now-listening.ts";
import { useChapterName } from "../use-chapter-name.ts";
import { playerWords } from "../words.ts";
import { writeDuration } from "../write-time.ts";
import "./chapters-sheet.css";

/** Shows the chapters, with the one that is heard in sight. */
export function ChaptersSheet(): ReactNode {
  const say = useWords(playerWords);
  const listening = useOpenRecording();
  const current = useRef<HTMLButtonElement>(null);
  const isOpen = listening !== undefined;
  useEffect(() => {
    // After the frame has given the focus to its heading, which stands at the top.
    if (isOpen) current.current?.scrollIntoView({ block: "center" });
  }, [isOpen]);
  return (
    <Sheet title={say("chapters")} isTall>
      {listening === undefined ? (
        <p>{say("nothingOpen")}</p>
      ) : (
        <Chapters listening={listening} current={current} />
      )}
    </Sheet>
  );
}

interface ChaptersProps {
  readonly listening: Listening;
  readonly current: Ref<HTMLButtonElement>;
}

function Chapters({ listening, current }: ChaptersProps): ReactNode {
  const [language] = useLanguage();
  const { chapter: now } = useListeningView(listening);
  const nameOf = useChapterName();
  return (
    <ol className="player-chapters" lang={listening.opened.book?.language}>
      {listening.chapters.map((chapter) => {
        const { number, startsAt, endsAt } = chapter;
        const isCurrent = number === now.number;
        return (
          <li key={number}>
            <button
              type="button"
              className="player-entry"
              ref={isCurrent ? current : undefined}
              aria-current={isCurrent ? "location" : undefined}
              onClick={() => {
                closeScreen("sheet.chapters");
                listening.goTo(startsAt);
              }}
            >
              <span className="player-entry-title">{nameOf(chapter)}</span>
              <span className="player-entry-length">
                {writeDuration(endsAt - startsAt, { language, unitDisplay: "short" })}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
