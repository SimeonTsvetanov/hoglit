// Finding a book on the shelf: what is typed, what fits it, and the Back that empties the field first.
import { useRef, useState } from "react";
import { addBackStep, dropBackStep } from "../../shell/layers/index.ts";
import type { ShelfBook } from "./arrange-shelf.ts";
import type { ShelfView } from "./shelf-store.ts";

/**
 * From how many books on the shelf has a field. The book to continue and two rows of three below it are about what a phone
 * shows at once: fewer are found faster with the eyes, and the shelf stays calm.
 */
const FEWEST_BOOKS = 8;

/** What the shelf needs to know of the search. */
interface Search {
  readonly hasField: boolean;
  readonly typed: string;
  readonly type: (text: string) => void;
  /** The books that fit, in the order of the shelf. Missing while nothing is typed. */
  readonly found: readonly ShelfBook[] | undefined;
}

/** Keeps what is typed for as long as the shelf is drawn: a book that was opened from what was found leads back to it. */
export function useSearch(view: ShelfView): Search {
  const [typed, setTyped] = useState("");
  const hasStep = useRef(false);
  const type = (text: string): void => {
    setTyped(text);
    if (text !== "" && !hasStep.current) {
      hasStep.current = true;
      addBackStep(() => {
        hasStep.current = false;
        setTyped("");
      });
    } else if (text === "" && hasStep.current) {
      hasStep.current = false;
      dropBackStep();
    }
  };
  if (view.state !== "read") return { hasField: false, typed, type, found: undefined };
  const { toContinue, others } = view.shelf;
  const books = toContinue === undefined ? others : [toContinue, ...others];
  // Spaces alone ask for nothing yet.
  const isAsking = typed.trim() !== "";
  const ids = new Set(isAsking ? view.find(typed).map(({ id }) => id) : []);
  return {
    hasField: books.length >= FEWEST_BOOKS || typed !== "",
    typed,
    type,
    found: isAsking ? books.filter(({ id }) => ids.has(id)) : undefined,
  };
}
