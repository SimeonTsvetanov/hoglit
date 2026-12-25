// The picture of a reward or of a seal. One that is not earned yet stands there as a grey shape.
import type { RewardCode, SealMetal } from "@app/core/rewards";
import type { ReactNode } from "react";
import emblems from "../pictures/emblems.svg";
import "./emblem.css";

interface EmblemProps {
  /** Its name in `pictures/emblems.svg`. */
  readonly of: `reward-${RewardCode}` | `seal-${SealMetal}`;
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
      <use href={`${emblems}#${of}`} />
    </svg>
  );
}
