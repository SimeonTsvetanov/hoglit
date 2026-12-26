// The moments of a scene, and what listens as long as it is played: all of it ends together.

/** What is to happen until a scene is over. */
export interface Cues {
  /** Does something so many milliseconds from now. */
  readonly after: (delay: number, act: () => void) => void;
  /** Ends what listens. */
  readonly signal: AbortSignal;
  readonly end: () => void;
}

/** Begins a scene. */
export function createCues(): Cues {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const over = new AbortController();
  return {
    after: (delay, act) => {
      timers.add(setTimeout(act, delay));
    },
    signal: over.signal,
    end: () => {
      for (const timer of timers) clearTimeout(timer);
      over.abort();
    },
  };
}
