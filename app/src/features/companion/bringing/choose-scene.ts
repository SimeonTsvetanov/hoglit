// Which scene is played and what is said in it: by chance, but never the same twice in a row.
import type { SceneKind } from "./stage.ts";

/** Who speaks: three ways to say the same. */
export type Voice = "one" | "two" | "three";

/** What is played for one import. */
export interface Choice {
  readonly kind: SceneKind;
  readonly voice: Voice;
}

const CHOICES: readonly Choice[] = (["one", "two", "three"] as const).flatMap((voice) => [
  { kind: "rope" as const, voice },
  { kind: "fishing" as const, voice },
]);

/**
 * Chooses among all that differ from the last one in both: another scene is what one notices.
 *
 * @param random - From 0 to 1, as `Math.random`.
 */
export function chooseScene(last: Choice | undefined, random: () => number): Choice {
  const others = CHOICES.filter(({ kind, voice }) => kind !== last?.kind && voice !== last?.voice);
  return others[Math.floor(random() * others.length)] ?? { kind: "rope", voice: "one" };
}

let last: Choice | undefined;
let current: Choice | undefined;

/** Returns what is played now. It stays the same while a reader closes the window and opens it again, until {@link endScene}. */
export function sceneNow(): Choice {
  current ??= chooseScene(last, Math.random);
  return current;
}

/** The books are there: the next ones come in another way. */
export function endScene(): void {
  last = current;
  current = undefined;
}
