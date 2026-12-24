// The sheet "Sleep timer": when the sound stops by itself.
import { type ReactNode, useId } from "react";
import { closeScreen, Sheet } from "../../../shell/layers/index.ts";
import { Icon, Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView, useOpenRecording } from "../now-listening.ts";
import { SLEEP_MINUTES, sleepAfter, type SleepTimer } from "../sleep-timer.ts";
import { playerWords } from "../words.ts";
import "./choices.css";

/** Sets the timer of the open recording. A choice closes the sheet: whoever wants to sleep has one press less. */
export function SleepSheet(): ReactNode {
  const say = useWords(playerWords);
  const listening = useOpenRecording();
  return (
    <Sheet title={say("sleep")}>
      {listening === undefined ? (
        <p>{say("nothingOpen")}</p>
      ) : (
        <SleepChoices listening={listening} />
      )}
    </Sheet>
  );
}

function SleepChoices({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const { sleep } = useListeningView(listening);
  const afterId = useId();
  const choose = (timer: SleepTimer | undefined): void => {
    listening.setSleep(timer);
    closeScreen("sheet.sleep");
  };
  return (
    <div className="player-choices">
      <p className="player-explained">{say("sleep.explained")}</p>
      <div className="player-choice-lines">
        <p className="player-choice-title" id={afterId}>
          {say("sleep.after")}
        </p>
        <Segments<number | undefined>
          labelledBy={afterId}
          choices={SLEEP_MINUTES.map((minutes) => ({
            value: minutes,
            text: String(minutes),
          }))}
          chosen={sleep?.until === "time" ? sleep.minutes : undefined}
          onChoose={(minutes) => {
            choose(minutes === undefined ? undefined : sleepAfter(minutes));
          }}
        />
      </div>
      <div className="player-choice-rows">
        <SleepRow
          text={say(listening.chapters.length > 1 ? "sleep.chapterEnd" : "sleep.bookEnd")}
          isChosen={sleep?.until === "chapterEnd"}
          onClick={() => {
            choose({ until: "chapterEnd" });
          }}
        />
        <SleepRow
          text={say("sleep.off")}
          isChosen={sleep === undefined}
          onClick={() => {
            choose(undefined);
          }}
        />
      </div>
    </div>
  );
}

interface SleepRowProps {
  readonly text: string;
  readonly isChosen: boolean;
  readonly onClick: () => void;
}

/** One answer as a row, with a tick when it holds. */
function SleepRow({ text, isChosen, onClick }: SleepRowProps): ReactNode {
  return (
    <button type="button" className="player-choice-row" aria-pressed={isChosen} onClick={onClick}>
      <span>{text}</span>
      {isChosen && <Icon name="tick" />}
    </button>
  );
}
