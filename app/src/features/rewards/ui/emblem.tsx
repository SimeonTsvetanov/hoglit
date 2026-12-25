// The picture of a reward or of a seal. One that is not earned yet stands there as a grey shape.
import type { ReactNode } from "react";
import { drawingOfEmblem, type EmblemCode } from "../../../shell/emblems/index.ts";
import "./emblem.css";

interface EmblemProps {
  readonly of: EmblemCode;
  readonly isEarned: boolean;
}

/** Draws it as large as its place. The name beside it says what it is. */
export function Emblem({ of, isEarned }: EmblemProps): ReactNode {
  return (
    <svg
      className="reward-emblem"
      data-earned={isEarned || undefined}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <use href={drawingOfEmblem(of)} />
    </svg>
  );
}
