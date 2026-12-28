// The field over the other books, with which a reader finds a book.
import type { ReactNode } from "react";
import { SearchField } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";

interface ShelfSearchFieldProps {
  readonly typed: string;
  readonly onType: (text: string) => void;
  /** How many books fit. Missing while nothing is typed. */
  readonly found: number | undefined;
}

/** Draws it, and in words how many books fit. */
export function ShelfSearchField({ typed, onType, found }: ShelfSearchFieldProps): ReactNode {
  const say = useWords(libraryWords);
  const sayCount = useSayCount(libraryWords);
  return (
    <SearchField
      label={say("search.label")}
      hint={say("search.hint")}
      clear={say("search.clear")}
      typed={typed}
      onType={onType}
    >
      {found === 0 && fillText(say("search.none"), { typed: typed.trim() })}
      {found !== undefined && found > 0 && sayCount("search.found", found)}
    </SearchField>
  );
}
