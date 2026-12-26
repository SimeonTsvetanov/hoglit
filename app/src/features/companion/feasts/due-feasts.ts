// What there is to celebrate. Only a comparison: the day and the level as they were, and as they are now.

/** What the hedgehog celebrates on the shelf. A book that is read to its end has its own moment, as it is put back (trophy.ts). */
export type Feast = "goal" | "level";

/** What the reader has reached. */
export interface Reached {
  readonly level: number;
  /** Whether the goal of today is reached. */
  readonly hasGoal: boolean;
}

/** Lists what is new, the small one first. A level that is lost, because the history was deleted, is no feast. */
export function feastsBetween(before: Reached, now: Reached): readonly Feast[] {
  const all: Feast[] = [];
  if (now.hasGoal && !before.hasGoal) all.push("goal");
  if (now.level > before.level) all.push("level");
  return all;
}
