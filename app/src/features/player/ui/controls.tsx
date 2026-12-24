// The five buttons: Play in the middle, and beside it one step and one chapter on each way.
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView } from "../now-listening.ts";
import { STEPS } from "../steps.ts";
import { type PlayerKey, playerWords } from "../words.ts";

/** The drawings, 24 wide and high. */
const SIGNS = {
  previous: "M6 5v14M19 5 9 12l10 7Z",
  next: "M18 5v14M5 5l10 7-10 7Z",
  back: "M12 5a8 8 0 1 1-7.6 5.5M12 1.5 8 5l4 3.5",
  forward: "M12 5a8 8 0 1 0 7.6 5.5M12 1.5 16 5l-4 3.5",
  play: "M8 5l12 7-12 7Z",
  pause: "M8 5v14M16 5v14",
} as const;

/** Shows the buttons of a recording. */
export function Controls({ listening }: { readonly listening: Listening }): ReactNode {
  const { isPlaying, chapter } = useListeningView(listening);
  const hasChapters = listening.chapters.length > 1;
  const isLast = chapter.number === listening.chapters.length - 1;
  return (
    <div className="player-controls">
      {hasChapters && (
        <Control
          name="previous"
          sign="previous"
          onPress={() => {
            listening.previousChapter();
          }}
        />
      )}
      <Control
        name="back"
        sign="back"
        seconds={STEPS.back}
        onPress={() => {
          listening.goBy(-STEPS.back);
        }}
      />
      <Control
        name={isPlaying ? "pause" : "play"}
        sign={isPlaying ? "pause" : "play"}
        isMain
        onPress={() => {
          listening.toggle();
        }}
      />
      <Control
        name="forward"
        sign="forward"
        seconds={STEPS.forward}
        onPress={() => {
          listening.goBy(STEPS.forward);
        }}
      />
      {hasChapters && (
        <Control
          name="next"
          sign="next"
          isIdle={isLast}
          onPress={() => {
            listening.nextChapter();
          }}
        />
      )}
    </div>
  );
}

interface ControlProps {
  readonly name: PlayerKey;
  readonly sign: keyof typeof SIGNS;
  /** Written into the sign. */
  readonly seconds?: number;
  readonly isMain?: boolean;
  /** Whether it can do nothing now. It keeps the focus. */
  readonly isIdle?: boolean;
  readonly onPress: () => void;
}

function Control({
  name,
  sign,
  seconds,
  isMain = false,
  isIdle = false,
  onPress,
}: ControlProps): ReactNode {
  const say = useWords(playerWords);
  return (
    <button
      type="button"
      className={isMain ? "player-control player-control--main" : "player-control"}
      aria-label={say(name)}
      aria-disabled={isIdle || undefined}
      onClick={onPress}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={SIGNS[sign]} />
        {seconds !== undefined && (
          <text x="12" y="13.4">
            {seconds}
          </text>
        )}
      </svg>
    </button>
  );
}
