// The sheet for time with a book that this app has not seen: how long, read or heard, today or yesterday, and one press.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type HandTime, HAND_MINUTES } from "@app/core/sessions";
import { type ReactNode, useState } from "react";
import { closeScreen, FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button, Segments, Slider } from "../../../shell/look/index.ts";
import { addByHand } from "../../../shell/recorder/index.ts";
import {
  fillText,
  useLanguage,
  useLaterWords,
  useWords,
  writeMinutes,
} from "../../../shell/words/index.ts";
import type { CompanionView } from "../companion-store.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { byHandWords } from "./by-hand-words.ts";
import { GrowingBook } from "./growing-book.tsx";
import { dayBefore, minutesWritten } from "./written-days.ts";
import { WrittenList } from "./written-list.tsx";
import "./by-hand.css";

/** The amounts at one touch: a stop of the bus, a coffee, an evening. */
const USUAL = [15, 30, 60, 120] as const;
const HOW = ["read", "listen"] as const;
const { least, most, step, mostOfDay } = HAND_MINUTES;

/** Opens it once its texts are there and it is known what was added before. */
export function ByHandSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(byHandWords);
  if (words === "missing") throw new Error("The texts for time by hand did not load.");
  const view = useCompanion(context);
  if (words !== "there" || view.state === "reading") return null;
  return <Opened context={context} view={view} />;
}

interface OpenedProps extends PartProps {
  readonly view: Exclude<CompanionView, { readonly state: "reading" }>;
}

function Opened({ context, view }: OpenedProps): ReactNode {
  const say = useWords(byHandWords);
  const sayCompanion = useWords(companionWords);
  if (view.state === "unreadable") {
    return (
      <Sheet title={say("title")}>
        <FailureNote failure={view.failure} />
      </Sheet>
    );
  }
  const name = view.name ?? sayCompanion("screen.title");
  return (
    <Sheet title={say("title")} isTall>
      <div className="by-hand">
        <p className="by-hand-lead">{fillText(say("lead"), { name })}</p>
        <Writing context={context} records={view.records} />
        <WrittenList context={context} records={view.records} />
      </div>
    </Sheet>
  );
}

interface WritingProps {
  readonly context: ModuleContext;
  readonly records: Extract<CompanionView, { readonly state: "read" }>["records"];
}

function Writing({ context, records }: WritingProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const [time, setTime] = useState<HandTime>({ minutes: 30, mode: "read", daysAgo: 0 });
  const [failure, setFailure] = useState<Failure>();
  const change = (part: Partial<HandTime>): void => {
    setTime((before) => ({ ...before, ...part }));
  };
  const day = time.daysAgo === 0 ? records.today : dayBefore(records.today);
  const isTooMuch = minutesWritten(records.sessions, day) + time.minutes > mostOfDay;
  const add = async (): Promise<void> => {
    const added = await addByHand(context.contextOf("shell.recorder"), time);
    if (added.ok) closeScreen("sheet.by-hand");
    else setFailure(added.error);
  };
  return (
    <>
      <Amount
        minutes={time.minutes}
        onChange={(minutes) => {
          change({ minutes });
        }}
      />
      <div className="by-hand-choices">
        <Segments
          label={say("how")}
          choices={HOW.map((value) => ({ value, text: say(`how.${value}`) }))}
          chosen={time.mode}
          onChoose={(mode) => {
            change({ mode });
          }}
        />
        <Segments
          label={say("when")}
          choices={[
            { value: 0, text: say("when.today") },
            { value: 1, text: say("when.yesterday") },
          ]}
          chosen={time.daysAgo}
          onChoose={(daysAgo) => {
            change({ daysAgo });
          }}
        />
      </div>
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

interface AmountProps {
  readonly minutes: number;
  readonly onChange: (minutes: number) => void;
}

/** The amount in large letters, the book that grows with it, a line to drag, and the usual amounts at one touch. */
function Amount({ minutes, onChange }: AmountProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const text = writeMinutes(minutes, language);
  return (
    <div className="by-hand-amount">
      <strong aria-hidden="true">{text}</strong>
      <GrowingBook share={(minutes - least) / (most - least)} />
      <Slider
        label={say("amount")}
        valueText={text}
        max={most - least} // the line begins at 0, and the amounts with the least one
        step={step}
        value={minutes - least}
        onHold={(at) => {
          if (at !== undefined) onChange(at + least);
        }}
        onMove={(at) => {
          onChange(at + least);
        }}
      />
      <div className="by-hand-usual">
        {USUAL.map((usual) => (
          <button
            key={usual}
            type="button"
            aria-pressed={usual === minutes}
            onClick={() => {
              onChange(usual);
            }}
          >
            {writeMinutes(usual, language)}
          </button>
        ))}
      </div>
    </div>
  );
}
