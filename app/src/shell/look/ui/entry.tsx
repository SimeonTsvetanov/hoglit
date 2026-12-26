// One thing that the reader has kept, such as a note or a word, in a list of them. Its styles are in entry.css.
import type { ReactNode } from "react";

interface EntryProps {
  /** What a press does. Without it the plate can only be read. */
  readonly onClick?: (() => void) | undefined;
  /** What it says. */
  readonly children: ReactNode;
  /** One `IconButton` at its end. */
  readonly aside?: ReactNode;
}

/**
 * Draws it as a plate of its own. The entries stand in one `Entries`.
 *
 * @example
 * <Entries><li><Entry onClick={go} aside={<IconButton … />}>…</Entry></li></Entries>
 */
export function Entry({ onClick, children, aside }: EntryProps): ReactNode {
  return (
    <div className="entry">
      {onClick === undefined ? (
        <div className="entry-way">{children}</div>
      ) : (
        <button type="button" className="entry-way" onClick={onClick}>
          {children}
        </button>
      )}
      {aside}
    </div>
  );
}

/** The list around them. Each child is a `<li>`. */
export function Entries({ children }: { readonly children: ReactNode }): ReactNode {
  return <ul className="entries">{children}</ul>;
}
