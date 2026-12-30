// A field for a few words, with its name above it and what there is to say about it below. Its styles are in text-field.css.
import { type ReactNode, type RefObject, useId } from "react";

interface TextFieldProps {
  /** Stands above the field. */
  readonly label: string;
  readonly written: string;
  readonly onWrite: (text: string) => void;
  /** As many letters as fit in. */
  readonly longest: number;
  /** What Enter does, which the keyboard of a phone shows. */
  readonly enter: "done" | "next" | "go";
  /** Stands below it all the time. */
  readonly hint?: string;
  /** Stands in the field while it is empty: what somebody could write. It also shows that there is a field. */
  readonly example?: string;
  /** What is wrong with the words. A screen reader says it at once. */
  readonly problem?: string | undefined;
  /** It is a code, no word of a language: the keyboard writes capital letters and corrects nothing. */
  readonly isCode?: boolean;
  /** For whoever puts the focus into it. */
  readonly field?: RefObject<HTMLInputElement | null>;
}

const AS_CODE = { autoCapitalize: "characters", autoCorrect: "off", spellCheck: false } as const;

/** Draws the field. The form around it says what becomes of the words. */
export function TextField({
  label,
  written,
  onWrite,
  longest,
  enter,
  hint,
  example,
  problem,
  isCode = false,
  field,
}: TextFieldProps): ReactNode {
  const [fieldId, belowId] = [useId(), useId()];
  const below = problem ?? hint;
  return (
    <div className="text-field">
      <label htmlFor={fieldId}>{label}</label>
      <input
        ref={field}
        id={fieldId}
        type="text"
        value={written}
        maxLength={longest}
        placeholder={example}
        autoComplete="off"
        enterKeyHint={enter}
        aria-invalid={problem !== undefined}
        aria-describedby={below === undefined ? undefined : belowId}
        onChange={(event) => {
          onWrite(event.target.value);
        }}
        {...(isCode && AS_CODE)}
      />
      {below !== undefined && (
        <p id={belowId} role={problem === undefined ? undefined : "alert"}>
          {below}
        </p>
      )}
    </div>
  );
}
