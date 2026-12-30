// The goal of a year: how many books. A number, a button on each side of it, and one to keep it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { closeScreen, FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { fillText, useLaterWords, useSayCount, useWords } from "../../../shell/words/index.ts";
import { planksWords } from "../planks-words.ts";
import {
  keepYearGoal,
  MOST_BOOKS,
  USUAL_YEAR,
  useYearOfBooks,
  type YearOfBooks,
} from "../year-goal.ts";
import { MINUS } from "./drawings.ts";
import "./year-goal-sheet.css";

/** Opens it once its texts and the number of this year are there. */
export function YearGoalSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const year = useYearOfBooks(context);
  if (words !== "there" || year === undefined) return null;
  return <Opened context={context} {...year} />;
}

function Opened({
  context,
  year,
  goal,
}: YearOfBooks & { readonly context: ModuleContext }): ReactNode {
  const say = useWords(planksWords);
  const sayCount = useSayCount(planksWords);
  const [books, setBooks] = useState(goal ?? USUAL_YEAR);
  const [failure, setFailure] = useState<Failure>();
  const keep = async (chosen: number | undefined): Promise<void> => {
    const refused = await keepYearGoal(context, year, chosen);
    if (refused === undefined) closeScreen("sheet.year-goal");
    else setFailure(refused);
  };
  return (
    <Sheet title={fillText(say("goal.title"), { year })}>
      <div className="library-year">
        <p>{fillText(say("goal.lead"), { year })}</p>
        <div className="library-year-count">
          <IconButton
            icon={MINUS}
            label={say("goal.fewer")}
            disabled={books <= 1}
            onClick={() => {
              setBooks(books - 1);
            }}
          />
          <output aria-label={fillText(sayCount("goal.count", books), { year })}>{books}</output>
          <IconButton
            icon="add"
            label={say("goal.more")}
            disabled={books >= MOST_BOOKS}
            onClick={() => {
              setBooks(books + 1);
            }}
          />
        </div>
        {failure && <FailureNote failure={failure} />}
        <Button kind="main" onClick={() => void keep(books)}>
          {say("goal.keep")}
        </Button>
        {goal !== undefined && (
          <Button onClick={() => void keep(undefined)}>{say("goal.drop")}</Button>
        )}
      </div>
    </Sheet>
  );
}
