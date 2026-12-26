// How far a long piece of work is, in words.
import type { ReactNode } from "react";
import { fillText, useSayPercent } from "../../../shell/words/index.ts";

interface ProgressLineProps {
  /** Said while nobody knows how far it is. */
  readonly begins: string;
  /** Said afterwards, with `{percent}` in it. */
  readonly goesOn: string;
  /** From 0 to 1. */
  readonly part: number | undefined;
}

/** Stands in a place with `role="status"`. It goes on in steps of ten, or a screen reader would speak without an end. */
export function ProgressLine({ begins, goesOn, part }: ProgressLineProps): ReactNode {
  const sayPercent = useSayPercent();
  if (part === undefined) return begins;
  return fillText(goesOn, { percent: sayPercent(Math.floor(part * 10) * 10) });
}
