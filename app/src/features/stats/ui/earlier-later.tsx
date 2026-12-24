// The way to the month or the year before and after: two buttons with their names, below the picture, where the thumb is.
import { type ReactNode, useEffect, useRef } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeMonth } from "../../../shell/words/index.ts";
import { type Neighbours, yearOf } from "../periods.ts";
import { statsWords } from "../words.ts";
import "./earlier-later.css";

const LABELS = {
  month: { earlier: "earlier.month", later: "later.month" },
  year: { earlier: "earlier.year", later: "later.year" },
} as const;

interface EarlierLaterProps {
  readonly period: keyof typeof LABELS;
  readonly neighbours: Neighbours;
  readonly onChoose: (month: string) => void;
}

/** Draws a button for each way that one can go. */
export function EarlierLater({ period, neighbours, onChoose }: EarlierLaterProps): ReactNode {
  const row = useRef<HTMLDivElement>(null);
  const { earlier, later } = neighbours;
  useEffect(() => {
    // At an end the button that was pressed goes away, and would take the focus along.
    if (document.activeElement !== document.body) return;
    row.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [earlier, later]);
  if (earlier === undefined && later === undefined) return null;
  return (
    <div ref={row} className="stats-ways">
      <Way way="earlier" period={period} month={earlier} onChoose={onChoose} />
      <Way way="later" period={period} month={later} onChoose={onChoose} />
    </div>
  );
}

interface WayProps extends Pick<EarlierLaterProps, "period" | "onChoose"> {
  readonly way: keyof Neighbours;
  readonly month: string | undefined;
}

function Way({ way, period, month, onChoose }: WayProps): ReactNode {
  const say = useWords(statsWords);
  const [language] = useLanguage();
  if (month === undefined) return <span />; // the other one keeps its side
  const name = period === "month" ? writeMonth(month, language) : yearOf(month);
  return (
    <button
      type="button"
      className={`stats-way stats-way--${way}`}
      aria-label={fillText(say(LABELS[period][way]), { name })}
      onClick={() => {
        onChoose(month);
      }}
    >
      {way === "earlier" && <Icon name="back" />}
      {name}
      {way === "later" && <Icon name="onward" />}
    </button>
  );
}
