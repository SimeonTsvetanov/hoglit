// Evening over a drawing: the same as a plum colour that is multiplied over it, but painted into the drawing itself, so that
// nothing has to be mixed anew while the room moves.
import { type ReactNode, useId } from "react";

/** What the evening leaves of red, green and blue where it is quite dark. */
const EVENING = [0.78, 0.56, 0.68] as const;

interface ShadeProps {
  /** From 0 to 1. */
  readonly darkness: number;
  readonly children: ReactNode;
}

/** Darkens what it holds. By day it leaves no trace. */
export function Shade({ darkness, children }: ShadeProps): ReactNode {
  const id = useId();
  if (darkness === 0) return <g>{children}</g>;
  const [red, green, blue] = EVENING.map((left) => (1 - (1 - left) * darkness).toFixed(3));
  return (
    <>
      <filter id={id} colorInterpolationFilters="sRGB" x="-5%" y="-5%" width="110%" height="110%">
        <feColorMatrix
          values={`${String(red)} 0 0 0 0 0 ${String(green)} 0 0 0 0 0 ${String(blue)} 0 0 0 0 0 1 0`}
        />
      </filter>
      <g filter={`url(#${CSS.escape(id)})`}>{children}</g>
    </>
  );
}
