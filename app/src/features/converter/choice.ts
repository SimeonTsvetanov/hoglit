// What the reader wants to have made, and what of it goes together.
import { type Screen, type Target, TARGET_FORMATS } from "@app/core/convert";

/** What the reader wants. */
export interface Choice {
  readonly target: Target;
  /** Missing: the pictures go along as they are. */
  readonly repairFor: Screen | undefined;
}

/** What nearly everybody needs: the format that all devices know, with pictures for one of the usual size. */
export const FIRST_CHOICE: Choice = { target: "epub", repairFor: "medium" };

/** Leaves out what this book or this format cannot have. The first of `targets` is there for every book. */
export function settleChoice({ target, repairFor }: Choice, targets: readonly Target[]): Choice {
  const possible = targets.includes(target) ? target : (targets[0] ?? FIRST_CHOICE.target);
  return {
    target: possible,
    repairFor: TARGET_FORMATS[possible].hasPictures ? repairFor : undefined,
  };
}
