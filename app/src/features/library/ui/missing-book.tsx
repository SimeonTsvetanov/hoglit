// What a sheet of a book says when the book has gone: another window can have removed it.
import type { ReactNode } from "react";
import { Sheet } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./book-sheet.css";

/** Draws the sheet that stands in for that of the book. */
export function MissingBook(): ReactNode {
  const say = useWords(libraryWords);
  return (
    <Sheet title={say("more.missing")}>
      <p className="library-sheet-missing">{say("more.missingText")}</p>
    </Sheet>
  );
}
