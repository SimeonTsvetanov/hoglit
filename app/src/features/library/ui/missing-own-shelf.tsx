// What a sheet of a shelf says when the shelf has gone: another window can have removed it.
import type { ReactNode } from "react";
import { Sheet } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { planksWords } from "../planks-words.ts";
import "./own-shelves.css";

/** Draws the sheet that stands in for that of the shelf. The texts are there already. */
export function MissingOwnShelf(): ReactNode {
  const say = useWords(planksWords);
  return (
    <Sheet title={say("own.missing")}>
      <p className="library-own-missing">{say("own.missingText")}</p>
    </Sheet>
  );
}
