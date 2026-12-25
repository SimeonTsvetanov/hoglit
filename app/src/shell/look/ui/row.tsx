// A row that leads somewhere, or says how something stands. Its styles are in row.css.
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon.tsx";

interface RowProps {
  readonly icon: IconName;
  /** What stands behind the row. */
  readonly text: string;
  /** A second, quieter line. */
  readonly note?: string | undefined;
  /** What a press does. */
  readonly onClick?: () => void;
  /** Where the row leads instead, when that is a page outside the screens of the app. */
  readonly href?: string;
}

/**
 * A row with a drawing, as in the settings of a phone: a button, a link, or neither when it only says something, which it then
 * says with a tick. Rows that belong together stand in one `Rows`.
 *
 * @example
 * <Rows><Row icon="shield" text={say("privacy.title")} href={privacyPath(language)} /></Rows>
 */
export function Row({ icon, text, note, onClick, href }: RowProps): ReactNode {
  const inside = (
    <>
      <span className="row-icon">
        <Icon name={icon} />
      </span>
      <span className="row-words">
        <span>{text}</span>
        {note !== undefined && <span className="row-note">{note}</span>}
      </span>
      <Icon name={onClick || href !== undefined ? "onward" : "tick"} />
    </>
  );
  if (href !== undefined) {
    return (
      <a className="row" href={href}>
        {inside}
      </a>
    );
  }
  if (!onClick) return <p className="row">{inside}</p>;
  return (
    <button type="button" className="row" onClick={onClick}>
      {inside}
    </button>
  );
}

/** One plate for the rows that belong together. */
export function Rows({ children }: { readonly children: ReactNode }): ReactNode {
  return <div className="rows">{children}</div>;
}
