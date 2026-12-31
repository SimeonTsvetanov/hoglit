// One shelf of the room: its name, a row of books that one pulls sideways, and the wood they stand on.
import { type ReactNode, useId, useState } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./plank.css";

/** The way to more than the row shows. */
interface WayOn {
  readonly label: string;
  /** Whether all books are shown already. Missing when the way leads to a sheet. */
  readonly isOpen?: boolean;
  readonly onPress: () => void;
}

interface PlankProps {
  readonly name: "started" | "wanted" | "new" | "own" | "finished";
  readonly title: string;
  readonly count: number;
  readonly wayOn?: WayOn | undefined;
  /** What stands between the name and the books. */
  readonly lead?: ReactNode;
  /** All books in rows below each other, in the place of the row. */
  readonly all?: ReactNode;
  /** The books of the row, as parts of a list. */
  readonly children: ReactNode;
}

/** Draws it. New books lie on no wood: nobody has put them anywhere yet. */
export function Plank(props: PlankProps): ReactNode {
  const { name, title, count, wayOn, lead, all, children } = props;
  const titleId = useId();
  return (
    <section className={`library-plank library-plank--${name}`} aria-labelledby={titleId}>
      <header className="library-plank-head">
        <h2 id={titleId}>{title}</h2>
        {count > 0 && <span className="library-plank-count">{count}</span>}
        {wayOn && (
          <button
            type="button"
            className="library-plank-on"
            aria-label={wayOn.label}
            aria-describedby={titleId}
            aria-expanded={wayOn.isOpen}
            aria-haspopup={wayOn.isOpen === undefined ? "dialog" : undefined}
            onClick={wayOn.onPress}
          >
            <Icon name="onward" />
          </button>
        )}
      </header>
      {lead}
      {all ?? (
        <>
          <ul
            className="library-plank-row"
            aria-labelledby={titleId}
            onFocus={({ target }) => {
              // Chromium leaves a button where it is when a part of it can be seen.
              if (target.matches(":focus-visible")) {
                target.scrollIntoView({ block: "nearest", inline: "nearest" });
              }
            }}
          >
            {children}
          </ul>
          {name !== "new" && <div className="library-plank-wood" />}
        </>
      )}
    </section>
  );
}

/** Whether a shelf shows all its books, and the way to them. */
export function useAll(hasMore: boolean): {
  readonly isOpen: boolean;
  readonly wayOn: WayOn | undefined;
} {
  const say = useWords(libraryWords);
  const [isAsked, setIsAsked] = useState(false);
  const isOpen = isAsked && hasMore;
  const wayOn = hasMore
    ? {
        label: say("plank.all"),
        isOpen,
        onPress: () => {
          setIsAsked(!isOpen);
        },
      }
    : undefined;
  return { isOpen, wayOn };
}
