// The field with which a reader looks for something, whatever is searched. Its styles are in search-field.css.
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "./button.tsx";

interface SearchFieldProps {
  /** Stands above the field. */
  readonly label: string;
  /** What can be typed. Shown while the field is empty. */
  readonly hint: string;
  /** The button that empties the field. */
  readonly clear: string;
  readonly typed: string;
  /** Called with every letter: what is found follows at once, so there is no button to begin. */
  readonly onType: (text: string) => void;
  /** `true` when nobody opens the screen for anything else: then the field has the focus, and a phone shows its keyboard. */
  readonly startsHere?: boolean;
  /** A picture beside the answer. */
  readonly picture?: ReactNode;
  /** Says how much was found. */
  readonly children: ReactNode;
}

/** Draws the field, the button that empties it, and below it what was found. */
export function SearchField({
  label,
  hint,
  clear,
  typed,
  onType,
  startsHere = false,
  picture,
  children,
}: SearchFieldProps): ReactNode {
  const fieldId = useId();
  const field = useRef<HTMLInputElement>(null);
  const startsHereAtFirst = useRef(startsHere);
  useEffect(() => {
    // A sheet is still below the edge of the window now, and would jump if the browser scrolled to the field.
    if (startsHereAtFirst.current) field.current?.focus({ preventScroll: true });
  }, []);
  return (
    <search className="search-area">
      <label htmlFor={fieldId}>{label}</label>
      <div className="search-line">
        <input
          ref={field}
          id={fieldId}
          className="search-field"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={hint}
          value={typed}
          onChange={(event) => {
            onType(event.target.value);
          }}
          onKeyDown={(event) => {
            // What was found is there already: the keyboard of a phone goes, so that all of it can be seen.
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
            {clear}
          </Button>
        )}
      </div>
      {/* Always there, because a screen reader says only what changes in a place that it knows already. */}
      <div className="search-answer">
        {picture}
        <p role="status">{children}</p>
      </div>
    </search>
  );
}
