// The screen of the numbers over time: a month as a calendar, a year, and all of it together.
import type { ReadingRecords } from "@app/core/metrics";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Segments } from "../../../shell/look/index.ts";
import { useLanguage, useWords, writeMonth } from "../../../shell/words/index.ts";
import { monthOf, yearOf } from "../periods.ts";
import { useReading } from "../use-reading.ts";
import { statsWords } from "../words.ts";
import { AboveWater } from "./above-water.tsx";
import { MonthPanel } from "./month-panel.tsx";
import { TotalPanel } from "./total-panel.tsx";
import { YearPanel } from "./year-panel.tsx";
import "./grows.css";
import "./stats-screen.css";

/** Shows what was read over time. It begins with this month. */
export function StatsScreen({ context }: PartProps): ReactNode {
  const say = useWords(statsWords);
  const view = useReading(context);
  if (view.state === "reading") return null; // for a moment: an empty calendar would look like a loss
  if (view.state === "unreadable") {
    return (
      <Screen title={say("menu.row")}>
        <FailureNote failure={view.failure} />
      </Screen>
    );
  }
  return (
    <Periods records={view.records}>
      {view.failure && <FailureNote failure={view.failure} />}
    </Periods>
  );
}

const LABELS = { month: "tabs.month", year: "tabs.year", total: "tabs.total" } as const;
type Period = keyof typeof LABELS;
const PERIODS: readonly Period[] = ["month", "year", "total"];

interface PeriodsProps {
  readonly records: ReadingRecords;
  /** What stands above the choice of the period. */
  readonly children: ReactNode;
}

function Periods({ records, children }: PeriodsProps): ReactNode {
  const say = useWords(statsWords);
  const [language] = useLanguage();
  const [period, setPeriod] = useState<Period>("month");
  /** `undefined` until the reader goes to another one: at midnight "this month" can become the next. */
  const [chosen, setChosen] = useState<string>();
  const month = chosen ?? monthOf(records.today);
  const isThisYear = yearOf(month) === yearOf(records.today);
  const title = {
    month: writeMonth(month, language, !isThisYear),
    year: yearOf(month),
    total: say("tabs.total"),
  }[period];
  return (
    <Screen title={title}>
      {children}
      <div className="stats">
        <Segments
          label={say("tabs.label")}
          choices={PERIODS.map((value) => ({ value, text: say(LABELS[value]) }))}
          chosen={period}
          onChoose={setPeriod}
        />
        <div className="stats-panel">
          {period === "month" && (
            <MonthPanel records={records} month={month} onChoose={setChosen} />
          )}
          {period === "year" && (
            <YearPanel
              records={records}
              month={month}
              onChoose={setChosen}
              onOpenMonth={(one) => {
                setChosen(one);
                setPeriod("month");
              }}
            />
          )}
          {period === "total" && <TotalPanel records={records} />}
        </div>
        <AboveWater />
      </div>
    </Screen>
  );
}
