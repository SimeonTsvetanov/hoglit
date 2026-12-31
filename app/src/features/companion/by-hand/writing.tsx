// What the reader writes down: all answers on one page, already filled in for a book that was closed just now. The day and the hour open
// from there, each on a page of its own.
import type { Failure, ModuleContext, Session, Stored } from "@app/core/contracts";
import { HAND_MINUTES, type HandTime } from "@app/core/sessions";
import { type ReactNode, useState } from "react";
import { momentOf, readMoment } from "../../../shell/daylight/index.ts";
import { closeScreen, FailureNote, Sheet } from "../../../shell/layers/index.ts";
import { Button, Segments } from "../../../shell/look/index.ts";
import { addByHand } from "../../../shell/recorder/index.ts";
import { fillText, useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { Amount } from "./amount.tsx";
import { byHandWords } from "./by-hand-words.ts";
import { fitStart, isLatest, type Start } from "./chosen-start.ts";
import { DayView } from "./day-view.tsx";
import { HourView } from "./hour-view.tsx";
import { useSteps } from "./use-steps.ts";
import { WhenButtons } from "./when-buttons.tsx";
import { minutesWritten } from "./written-days.ts";
import { WrittenList } from "./written-list.tsx";

const HOW = ["read", "listen"] as const;
const { mostOfDay } = HAND_MINUTES;

interface WritingProps {
  readonly context: ModuleContext;
  readonly records: { readonly sessions: readonly Stored<Session>[]; readonly today: string };
  /** The name of the hedgehog. */
  readonly name: string;
}

/** The heading of each page. */
const TITLES = { all: "title", day: "day.title", hour: "hour.title" } as const;

/** Draws the sheet with the page that is open, and keeps the answers of all. */
export function Writing({ context, records, name }: WritingProps): ReactNode {
  const say = useWords(byHandWords);
  const { today } = records;
  const [now] = useState(readMoment);
  const [time, setTime] = useState<Omit<HandTime, "start">>({
    minutes: 30,
    mode: "read",
  });
  const [chosen, setChosen] = useState<Start>();
  const { minutes, mode } = time;
  const { question, before, ask, goBack } = useSteps();
  const start = fitStart(chosen, minutes, now);
  return (
    <Sheet title={say(TITLES[question])} onBack={question === "all" ? undefined : goBack} isTall>
      {question === "all" && (
        <Answers context={context} records={records} time={time} start={start}>
          <p className="by-hand-lead">{fillText(say("lead"), { name })}</p>
          <Amount
            minutes={minutes}
            onChange={(next) => {
              setTime({ mode, minutes: next });
            }}
          />
          <div className="by-hand-choices">
            <Segments
              label={say("how")}
              choices={HOW.map((value) => ({ value, text: say(`how.${value}`) }))}
              chosen={mode}
              onChoose={(next) => {
                setTime({ minutes, mode: next });
              }}
            />
            <WhenButtons {...{ start, minutes, today, before }} onAsk={ask} />
          </div>
        </Answers>
      )}
      {question === "day" && (
        <DayView
          records={records}
          chosen={start.day}
          onChoose={(day) => {
            setChosen({ day, minute: start.minute });
            ask("hour");
          }}
        />
      )}
      {question === "hour" && (
        <HourView
          {...{ start, minutes, today }}
          isLatest={isLatest(start, minutes, now)}
          onChange={setChosen}
          onDone={goBack}
        />
      )}
    </Sheet>
  );
}

interface AnswersProps extends Pick<WritingProps, "context" | "records"> {
  readonly time: Omit<HandTime, "start">;
  readonly start: Start;
  readonly children: ReactNode;
}

/** The page with all answers, below them the button that stores them, and what was stored before. */
function Answers({ context, records, time, start, children }: AnswersProps): ReactNode {
  const written = minutesWritten(records.sessions, start.day);
  return (
    <div className="by-hand">
      {children}
      <Add context={context} time={time} start={start} written={written} />
      <WrittenList context={context} records={records} />
    </div>
  );
}

interface AddProps extends Pick<AnswersProps, "context" | "time" | "start"> {
  /** How many minutes that day has already. */
  readonly written: number;
}

/** The button that stores it, and what speaks against it. */
function Add({ context, time, start, written }: AddProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const [failure, setFailure] = useState<Failure>();
  const isTooMuch = written + time.minutes > mostOfDay;
  const add = async (): Promise<void> => {
    const added = await addByHand(context.contextOf("shell.recorder"), {
      ...time,
      start: momentOf(start.day, start.minute),
    });
    if (added.ok) closeScreen("sheet.by-hand");
    else setFailure(added.error);
  };
  return (
    <>
      {failure && <FailureNote failure={failure} />}
      {isTooMuch && (
        <p role="status">{fillText(say("tooMuch"), { time: writeMinutes(mostOfDay, language) })}</p>
      )}
      <Button kind="main" disabled={isTooMuch} onClick={() => void add()}>
        {fillText(say("add"), { time: writeMinutes(time.minutes, language) })}
      </Button>
    </>
  );
}
