// Says in every cabin that something bites at the rod.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { shipWords } from "../../later-words.ts";

interface BitesProps {
  /** How many pieces of furniture are at the rod. */
  readonly count: number;
  readonly onPull: () => void;
}

/** Draws the button over the bar. Nothing while the sea is quiet. */
export function Bites({ count, onPull }: BitesProps): ReactNode {
  const say = useWords(shipWords);
  if (count === 0) return null;
  return (
    <button type="button" className="ship-bites" data-scenery onClick={onPull}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 1.5v7" />
        <circle cx="12" cy="13" r="4.5" />
        <path d="M3 18.5q3-2 6 0t6 0 6 0" />
      </svg>
      {count === 1 ? say("catch.bites") : fillText(say("catch.more"), { count: String(count) })}
    </button>
  );
}
