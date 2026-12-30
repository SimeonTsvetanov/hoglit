// How much the reader liked a book: one to five paws.
import type { ReactNode } from "react";
import { MOST_PAWS } from "@app/core/library";
import { useSayCount, useWords } from "../../../shell/words/index.ts";
import { planksWords } from "../planks-words.ts";
import { Paw } from "./paw.tsx";
import "./paws.css";

const ALL = Array.from({ length: MOST_PAWS }, (_, index) => index + 1);

interface PawsProps {
  readonly given: number | undefined;
  /** What a touch does. Without it they are only shown. */
  readonly onGive?: (paws: number) => void;
}

/** Draws them as answers of which one holds, so that the arrow keys go through them. */
export function Paws({ given = 0, onGive }: PawsProps): ReactNode {
  const say = useWords(planksWords);
  const sayCount = useSayCount(planksWords);
  if (onGive === undefined) {
    return (
      <span className="library-paws" role="img" aria-label={sayCount("finished.paws", given)}>
        {ALL.map((paws) => (
          <span key={paws} className="library-paws-one" data-given={paws <= given ? "" : undefined}>
            <Paw />
          </span>
        ))}
      </span>
    );
  }
  return (
    <fieldset className="library-paws library-paws--to-give">
      <legend>{say("finished.question")}</legend>
      {ALL.map((paws) => (
        <label key={paws} className="library-paws-one" data-given={paws <= given ? "" : undefined}>
          <input
            type="radio"
            name="paws"
            checked={paws === given}
            aria-label={sayCount("finished.paws", paws)}
            onChange={() => {
              onGive(paws);
            }}
          />
          <Paw />
        </label>
      ))}
    </fieldset>
  );
}
