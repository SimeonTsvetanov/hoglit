// The sheet "Sleep timer": when the sound stops by itself.
import type { ReactNode } from "react";
import { closeScreen, Sheet } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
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
  const choose = (timer: SleepTimer | undefined): void => {
    listening.setSleep(timer);
    closeScreen("sheet.sleep");
  };
  return (
    <div className="player-choices">
      <p className="player-explained">{say("sleep.explained")}</p>
      <div className="player-choice-grid">
        {SLEEP_MINUTES.map((minutes) => (
          <Button
            key={minutes}
            aria-pressed={sleep?.until === "time" && sleep.minutes === minutes}
            onClick={() => {
              choose(sleepAfter(minutes));
            }}
          >
            {fillText(say("sleep.minutes"), { count: String(minutes) })}
          </Button>
        ))}
      </div>
      <div className="player-choice-lines">
        <Button
          aria-pressed={sleep?.until === "chapterEnd"}
          onClick={() => {
            choose({ until: "chapterEnd" });
          }}
        >
          {say(listening.chapters.length > 1 ? "sleep.chapterEnd" : "sleep.bookEnd")}
        </Button>
        <Button
          aria-pressed={sleep === undefined}
          onClick={() => {
            choose(undefined);
          }}
        >
          {say("sleep.off")}
        </Button>
      </div>
    </div>
  );
}
