// Tells a new push of the wheel or the fingers from the rest of the one before. A touchpad goes on sending for a second after the
// fingers have left it, ever weaker; were each of these a push, one stroke would run through several pictures.

/** After this much silence, in milliseconds, whatever comes is a new push. */
const SILENCE = 150;
/** So far back, in milliseconds, a push is compared with the ones before it. */
const LOOK_BACK = 200;
/** A push that fades is soon weaker than this share of the strongest one just before it. */
const AS_STRONG = 0.9;
/** Weaker than this, in pixels, the end of a stroke trembles and says nothing. */
const TREMBLE = 4;

/** One message of the wheel: when it came, in milliseconds, and how far it pushes, in pixels. */
export interface Push {
  readonly at: number;
  readonly by: number;
}

/** Returns a function that is given every message in turn, and says of each whether it begins a push of its own. */
export function listenForPushes(): (push: Push) => boolean {
  let before: readonly Push[] = [];
  return ({ at, by }) => {
    const last = before.at(-1);
    before = before.filter((push) => at - push.at <= LOOK_BACK);
    const strongest = Math.max(0, ...before.map((push) => Math.abs(push.by)));
    before = [...before, { at, by }];
    if (last === undefined || at - last.at > SILENCE) return true;
    if (Math.sign(by) !== Math.sign(last.by)) return Math.abs(by) >= TREMBLE;
    return Math.abs(by) >= Math.max(TREMBLE, strongest * AS_STRONG);
  };
}
