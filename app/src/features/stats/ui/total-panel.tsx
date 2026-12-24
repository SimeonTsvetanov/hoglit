// All time: a quiet list of numbers, and a shelf with a spine for each book that was finished.
import type { ReadingRecords } from "@app/core/metrics";
import type { ReactNode } from "react";
import {
  fillText,
  useLanguage,
  useSayCount,
  useWords,
  writeCount,
  writeHour,
  writeSeconds,
} from "../../../shell/words/index.ts";
import { countAllDays, listTotals, type TotalLine } from "../total.ts";
import { statsWords } from "../words.ts";
import { BookSpines } from "./book-spines.tsx";
import "./total-panel.css";

/** Draws the list, or for a new reader how it begins. */
export function TotalPanel({ records }: { readonly records: ReadingRecords }): ReactNode {
  const say = useWords(statsWords);
  const lines = listTotals(records);
  if (lines.length === 0) return <p>{say("total.empty")}</p>;
  const finished = lines.find(({ label }) => label === "total.finished")?.amount ?? 0;
  return (
    <>
      <dl className="stats-totals">
        {lines.map((line) => (
          <div key={line.label} className="stats-total">
            <dt>{say(line.label)}</dt>
            <dd>
              <Amount line={line} allDays={countAllDays(records)} />
            </dd>
          </div>
        ))}
      </dl>
      <BookSpines count={finished} />
    </>
  );
}

interface AmountProps {
  readonly line: TotalLine;
  /** The days since the first day of use. */
  readonly allDays: number;
}

function Amount({ line: { form, amount }, allDays }: AmountProps): ReactNode {
  const say = useWords(statsWords);
  const sayCount = useSayCount(statsWords);
  const [language] = useLanguage();
  switch (form) {
    case "seconds":
      return writeSeconds(amount, language);
    case "hour":
      return writeHour(amount, language);
    case "count":
      return writeCount(amount, language);
    case "estimate":
      return fillText(say("total.about"), { number: writeCount(amount, language) });
    case "daysOf":
      return fillText(sayCount("total.daysOf", allDays), { days: writeCount(amount, language) });
  }
}
