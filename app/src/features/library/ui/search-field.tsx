// The field over the shelf with which a reader finds a book.
import { type ReactNode, useId, useRef } from "react";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./search-field.css";

interface SearchFieldProps {
  readonly typed: string;
  /** Called with every letter: the books below follow at once, so there is no button to begin. */
  readonly onType: (text: string) => void;
  /** How many books fit. Missing while nothing is typed. */
  readonly found: number | undefined;
}

/** Draws the field, the button that empties it, and in words how many books fit. */
export function SearchField({ typed, onType, found }: SearchFieldProps): ReactNode {
  const say = useWords(libraryWords);
  const sayCount = useSayCount(libraryWords);
  const fieldId = useId();
  const field = useRef<HTMLInputElement>(null);
  return (
    <search className="library-search">
      <label htmlFor={fieldId}>{say("search.label")}</label>
      <div className="library-search-line">
        <input
          ref={field}
          id={fieldId}
          className="library-search-field"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={say("search.hint")}
          value={typed}
          onChange={(event) => {
            onType(event.target.value);
          }}
          onKeyDown={(event) => {
            // The books are there already: the keyboard of a phone goes, so that all of them can be seen.
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
        {typed !== "" && (
          <Button
            onClick={() => {
              onType("");
              field.current?.focus();
            }}
          >
            {say("search.clear")}
          </Button>
        )}
      </div>
      {/* Always there, because a screen reader says only what changes in a place that it knows already. */}
      <p role="status">
        {found === 0 && fillText(say("search.none"), { typed: typed.trim() })}
        {found !== undefined && found > 0 && sayCount("search.found", found)}
      </p>
    </search>
  );
}
