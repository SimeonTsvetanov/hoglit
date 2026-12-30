// How far the reader is with the books of this year, below the name of the finished ones and in the sheet of a finished book.
import type { ModuleContext } from "@app/core/contracts";
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { fillText, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { planksWords } from "../planks-words.ts";
import { useYearOfBooks, type YearOfBooks } from "../year-goal.ts";
import "./goal-line.css";

interface GoalLineProps {
  readonly context: ModuleContext;
  /** Anything that is another one once a book more is finished: the year is counted anew then. */
  readonly asOf?: unknown;
}

/** A button that leads to the goal. Nothing until all of it is known, so that it never jumps from one number to another. */
export function GoalLine({ context, asOf }: GoalLineProps): ReactNode {
  const words = useLaterWords(planksWords);
  const year = useYearOfBooks(context, asOf);
  if (words !== "there" || year === undefined) return null;
  return <Line {...year} />;
}

function Line({ year, finished, goal }: YearOfBooks): ReactNode {
  const sayYear = useSayYear();
  return (
    <button
      type="button"
      className="library-goal"
      aria-haspopup="dialog"
      onClick={() => {
        openScreen("sheet.year-goal");
      }}
    >
      <span>{sayYear({ year, finished, goal })}</span>
      {goal !== undefined && (
        <progress value={Math.min(finished, goal)} max={goal} aria-hidden="true" />
      )}
    </button>
  );
}

/** Says "9 of 12 books in 2026", and without a goal asks for one. */
function useSayYear(): (of: YearOfBooks) => string {
  const say = useWords(planksWords);
  return ({ year, finished, goal }) => {
    if (goal === undefined) return fillText(say("goal.set"), { year });
    const key = finished >= goal ? "goal.reached" : "goal.of";
    return fillText(say(key), { year, count: String(finished), goal: String(goal) });
  };
}
