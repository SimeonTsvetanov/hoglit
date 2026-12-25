// How much of a reward is done, as a bar. The words beside it say the same.
import type { ReactNode } from "react";
import "./progress-bar.css";

/** Draws a share from 0 to 1. */
export function ProgressBar({ share }: { readonly share: number }): ReactNode {
  return (
    <svg className="reward-bar" viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
      <rect className="reward-bar-done" width={share * 100} height="1" />
    </svg>
  );
}
