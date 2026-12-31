// Which question of the sheet is open. The first one has all the answers; the day and the hour open from it, and lead back to it.
import { useRef, useState } from "react";
import { addBackStep, dropBackStep } from "../../../shell/layers/index.ts";

/** The questions of the sheet. */
export type Question = "all" | "day" | "hour";

/** What the sheet can do with them. */
export interface Steps {
  readonly question: Question;
  /** The question that was open before: the focus comes back to its button. */
  readonly before: Question | undefined;
  readonly ask: (question: "day" | "hour") => void;
  readonly goBack: () => void;
}

/** Keeps the open question. Back on the phone goes to the first one, and does not close the sheet. */
export function useSteps(): Steps {
  const [asked, setAsked] = useState<Pick<Steps, "question" | "before">>({
    question: "all",
    before: undefined,
  });
  const isInside = useRef(false);
  const show = (next: Question): void => {
    isInside.current = next !== "all";
    setAsked((last) => ({ question: next, before: last.question }));
  };
  return {
    ...asked,
    ask: (next) => {
      // From the day to the hour one Back is still enough.
      if (!isInside.current) {
        addBackStep(() => {
          show("all");
        });
      }
      show(next);
    },
    goBack: () => {
      if (!isInside.current) return;
      show("all");
      dropBackStep();
    },
  };
}
