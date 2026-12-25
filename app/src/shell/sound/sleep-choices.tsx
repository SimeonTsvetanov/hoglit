// When a voice falls silent by itself.
import { type ReactNode, useId } from "react";
import { Icon, Segments } from "../look/index.ts";
import { useWords } from "../words/index.ts";
import { SLEEP_MINUTES, sleepAfter, type SleepTimer } from "./sleep-timer.ts";
import { soundWords } from "./words.ts";

interface SleepChoicesProps {
  readonly sleep: SleepTimer | undefined;
  /** What happens when the time is over. */
  readonly explained: string;
  /** What the end of the chapter is called here: a recording without chapters has only its own. */
  readonly chapterEnd: string;
  readonly onChoose: (sleep: SleepTimer | undefined) => void;
}

/** Offers some minutes, the end of the chapter, and no timer. */
export function SleepChoices({
  sleep,
  explained,
  chapterEnd,
  onChoose,
}: SleepChoicesProps): ReactNode {
  const say = useWords(soundWords);
  const afterId = useId();
  return (
    <div className="sound-choices">
      <p className="sound-explained">{explained}</p>
      <div className="sound-choice-lines">
        <p className="sound-choice-title" id={afterId}>
          {say("sleep.after")}
        </p>
        <Segments<number | undefined>
          labelledBy={afterId}
          choices={SLEEP_MINUTES.map((minutes) => ({ value: minutes, text: String(minutes) }))}
          chosen={sleep?.until === "time" ? sleep.minutes : undefined}
          onChoose={(minutes) => {
            onChoose(minutes === undefined ? undefined : sleepAfter(minutes));
          }}
        />
      </div>
      <div className="sound-choice-rows">
        <ChoiceRow
          text={chapterEnd}
          isChosen={sleep?.until === "chapterEnd"}
          onClick={() => {
            onChoose({ until: "chapterEnd" });
          }}
        />
        <ChoiceRow
          text={say("sleep.off")}
          isChosen={sleep === undefined}
          onClick={() => {
            onChoose(undefined);
          }}
        />
      </div>
    </div>
  );
}

interface ChoiceRowProps {
  readonly text: string;
  readonly isChosen: boolean;
  readonly onClick: () => void;
}

/** One answer as a row, with a tick when it holds. */
export function ChoiceRow({ text, isChosen, onClick }: ChoiceRowProps): ReactNode {
  return (
    <button type="button" className="sound-choice-row" aria-pressed={isChosen} onClick={onClick}>
      <span>{text}</span>
      {isChosen && <Icon name="tick" />}
    </button>
  );
}
