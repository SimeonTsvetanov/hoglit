// The large numbers above the calendar and the year: time, "10 of 13 days", books finished.
import type { ReactNode } from "react";
import {
  useLanguage,
  useSayCount,
  useWords,
  writeCount,
  writeSeconds,
} from "../../../shell/words/index.ts";
import type { Summary } from "../periods.ts";
import { statsWords } from "../words.ts";
import "./summary-line.css";

/** Each is one sentence for a screen reader: "10 of 13 days". A book finished has the colour of its day beside it. */
export function SummaryLine({ summary }: { readonly summary: Summary }): ReactNode {
  const say = useWords(statsWords);
  const sayCount = useSayCount(statsWords);
  const [language] = useLanguage();
  const { seconds, daysWithBook, daysThatCount, booksFinished } = summary;
  return (
    <ul className="stats-summary">
      <li>
        <strong>{writeSeconds(seconds, language)}</strong> <span>{say("summary.time")}</span>
      </li>
      <li>
        <strong>{writeCount(daysWithBook, language)}</strong>{" "}
        <span>{sayCount("summary.days", daysThatCount)}</span>
      </li>
      {booksFinished > 0 && (
        <li>
          <strong>{writeCount(booksFinished, language)}</strong>{" "}
          <span className="stats-finished">{sayCount("summary.finished", booksFinished)}</span>
        </li>
      )}
    </ul>
  );
}
