// Which step of several this is, as a row of dots. The words are there for whoever does not see the dots.
import type { ReactNode } from "react";

interface StepDotsProps {
  /** The step that is open, from 1. */
  readonly number: number;
  /** How many steps there are. */
  readonly count: number;
  /** The same in words, such as "Step 1 of 3". A screen reader says them with the heading. */
  readonly label: string;
}

/**
 * Draws one dot for each step: the open one is long, those before it are full.
 *
 * @example
 * <Step progress={<StepDots number={2} count={3} label={say("progress")} />} … />
 */
export function StepDots({ number, count, label }: StepDotsProps): ReactNode {
  return (
    <>
      <span className="step-dots" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <span
            key={index}
            className="step-dot"
            data-open={index + 1 === number ? "" : undefined}
            data-done={index + 1 < number ? "" : undefined}
          />
        ))}
      </span>
      <span className="step-words">{label}</span>
    </>
  );
}
