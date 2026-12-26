// What the window shows of an import. The import forgets a book as soon as it is told; the window still has to lift it.
import { useState } from "react";
import { type BookOnItsWay, type UnderWay, useUnderWay } from "../../../shell/import/index.ts";
import type { Arrival } from "./rope-run.ts";

/** The books on their way, as the window shows them. */
export interface ShownArrival extends Arrival {
  /** Which file it is, and of how many. */
  readonly number: number;
  readonly count: number;
  /** The last one of which anything is known. Missing until then. */
  readonly book: BookOnItsWay | undefined;
}

const BEGINNING: ShownArrival = { part: 0, isThere: false, number: 1, count: 1, book: undefined };

/** Returns what is shown next. `undefined`: nothing is on its way, or nothing new has come of it. */
export function showNext(
  before: ShownArrival | undefined,
  now: UnderWay,
): ShownArrival | undefined {
  // The shelf puts its note away while the hedgehog is still glad.
  if (now.state === "none") return before?.isThere === true ? before : undefined;
  if (now.state === "over") {
    return now.addedCount > 0 ? { ...(before ?? BEGINNING), part: 1, isThere: true } : undefined;
  }
  if (now.progress === undefined) return BEGINNING;
  const { part, number, count, book } = now.progress;
  return { part, number, count, isThere: false, book: book ?? before?.book };
}

/** Follows the import for as long as the window is open. */
export function useArrival(): ShownArrival | undefined {
  const now = useUnderWay();
  const [seen, setSeen] = useState(now);
  const [shown, setShown] = useState(() => showNext(undefined, now));
  if (seen === now) return shown;
  // During the drawing and not after it, so that no picture is ever drawn from the old state.
  const next = showNext(shown, now);
  setSeen(now);
  setShown(next);
  return next;
}
