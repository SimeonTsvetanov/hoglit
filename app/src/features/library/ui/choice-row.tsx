// A row that is chosen with a touch and let go with the next one: a shelf for a book, or a book for a shelf.
import { type ReactNode, useEffect, useRef } from "react";
import { Icon } from "../../../shell/look/index.ts";
import "./choice-row.css";

interface ChoiceRowProps {
  /** The picture before the words. */
  readonly lead: ReactNode;
  readonly text: string;
  /** The language of the text, when it is the title of a book. */
  readonly language?: string | undefined;
  /** A second, quieter line. */
  readonly note?: string | undefined;
  readonly isChosen: boolean;
  /** `true` for one that has come this moment: it takes the focus, which was on what has made it. */
  readonly isFresh?: boolean;
  readonly onChange: (isChosen: boolean) => void;
}

/** Draws it, with a tick that fills at its end. Rows that belong together stand in one `ChoiceRows`. */
export function ChoiceRow(props: ChoiceRowProps): ReactNode {
  const { lead, text, language, note, isChosen, isFresh = false, onChange } = props;
  const row = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isFresh) row.current?.focus({ preventScroll: true });
  }, [isFresh]);
  return (
    <button
      ref={row}
      type="button"
      role="checkbox"
      aria-checked={isChosen}
      className={`library-choice${isFresh ? " library-choice--fresh" : ""}`}
      onClick={() => {
        onChange(!isChosen);
      }}
    >
      {lead}
      <span className="library-choice-words">
        <span lang={language}>{text}</span>
        {note !== undefined && note !== "" && <small>{note}</small>}
      </span>
      <span className="library-choice-tick" aria-hidden="true">
        <Icon name="tick" />
      </span>
    </button>
  );
}

/** The list around them. Each child is a `<li>`. */
export function ChoiceRows({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactNode {
  return (
    <ul className="library-choices" aria-label={label}>
      {children}
    </ul>
  );
}
