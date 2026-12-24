// The books that were finished, drawn as spines on a shelf: one for each.
import type { ReactNode } from "react";

/** The drawing is so wide, and a spine is so wide with the gap behind it, while there is room. */
const WIDTH = 340;
const WIDEST = 20;
const HEIGHT = 74;
/** A shelf on which more stand would be a grey field. The list says the number. */
const MOST = 170;
/** How high they stand, one after the other: no two neighbours are the same. */
const HEIGHTS = [44, 64, 58, 52, 46, 68, 60, 54, 48, 70, 62] as const;

/** Only for the eye: "Books finished" in the list says the same. */
export function BookSpines({ count }: { readonly count: number }): ReactNode {
  if (count === 0) return null;
  const shown = Math.min(count, MOST);
  const step = Math.min(WIDEST, WIDTH / shown);
  return (
    <svg className="stats-spines" viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`} aria-hidden>
      {Array.from({ length: shown }, (_, index) => {
        const height = HEIGHTS[index % HEIGHTS.length] ?? HEIGHT;
        return (
          <rect
            key={index}
            className="stats-spine"
            x={index * step}
            y={HEIGHT - height}
            width={step * 0.85}
            height={height}
            rx={Math.min(2.5, step / 6)}
          />
        );
      })}
    </svg>
  );
}
