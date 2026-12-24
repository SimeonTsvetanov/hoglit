// What this month writes on the calendar: today's date in small drawn digits, and a dot for each day.
import type { ReactNode } from "react";
import type { MonthDay } from "../../month-dots.ts";
import { ROOM_COLOURS } from "../../room-colours.ts";

/** The strokes of each digit in a box 5 wide and 8 high. They are a drawing: the room holds no text. */
const DIGITS: Readonly<Record<string, string>> = {
  "0": "M0 2Q0 0 2.5 0T5 2V6Q5 8 2.5 8T0 6Z",
  "1": "M1 1.6L3 0V8",
  "2": "M0 2Q0 0 2.5 0T5 2.2Q5 3.6 0 8H5",
  "3": "M0 0H5L2.4 3.2Q5 3.2 5 5.6T2.4 8Q.6 8 0 6.8",
  "4": "M3.8 8V0L0 5.6H5",
  "5": "M4.6 0H.6L.2 3.6Q5 2 5 5.4T2.4 8Q.6 8 0 6.8",
  "6": "M4 0Q0 2.6 0 5.4T2.5 8T5 5.6T2.5 3.2T0 5.4",
  "7": "M0 0H5L1.8 8",
  "8": "M2.5 3.7Q.3 3.7 .3 1.9T2.5 0T4.7 1.9T2.5 3.7Q0 3.7 0 5.8T2.5 8T5 5.8T2.5 3.7",
  "9": "M1 8Q5 5.4 5 2.6T2.5 0T0 2.4T2.5 4.8T5 2.6",
  ".": "M2.4 7.8V8",
};
const DIGIT_STEP = 7;
/** The middle of the calendar, and its first column. */
const MIDDLE = 292;
const FIRST_COLUMN = 258.5;
const COLUMN = 11.2;

function TodayInDigits({ today }: { readonly today: string }): ReactNode {
  const [, month = "", date = ""] = today.split("-");
  const signs = Array.from(`${String(Number(date))}.${month}`);
  const start = MIDDLE - (signs.length * DIGIT_STEP - 2) / 2;
  const strokes = signs.map((sign, index) => ({ d: DIGITS[sign], x: start + index * DIGIT_STEP }));
  return (
    <g
      fill="none"
      stroke={ROOM_COLOURS.light}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {strokes.map(({ d, x }) => (
        <path key={x} transform={`translate(${String(x)} 80)`} d={d} />
      ))}
    </g>
  );
}

interface MonthOnWallProps {
  readonly today: string;
  readonly days: readonly MonthDay[];
}

/** Draws the days. The one that is today has a ring. */
export function MonthOnWall({ today, days }: MonthOnWallProps): ReactNode {
  const isLong = (days.at(-1)?.row ?? 0) > 4;
  const [first, step] = isLong ? [101, 10.6] : [104, 12];
  const date = Number(today.slice(8));
  return (
    <>
      <TodayInDigits today={today} />
      {days.map((day) => {
        const [x, y] = [FIRST_COLUMN + day.column * COLUMN, first + day.row * step];
        const hasBook = day.share !== undefined;
        return (
          <g key={day.date}>
            {day.date === date && (
              <circle
                cx={x}
                cy={y}
                r="5.4"
                fill="none"
                stroke={ROOM_COLOURS.ink}
                strokeWidth="1.2"
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={hasBook ? 3 + day.share * 1.7 : 1.9}
              fill={hasBook ? ROOM_COLOURS.ember : ROOM_COLOURS.pale}
            />
          </g>
        );
      })}
    </>
  );
}
