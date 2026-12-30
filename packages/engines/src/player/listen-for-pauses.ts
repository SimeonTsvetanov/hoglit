// Listens to the sound while it plays, and says when a pause between two sentences begins and when the voice is back.
import { createSilenceEar } from "./silence.ts";

/** How often it listens, in milliseconds. The first word after a pause is heard so much too fast at most. */
const LISTEN_EVERY_MS = 20;
/** Nobody has listened for so long: the browser saves its strength, and would let the next word go by too. */
const TOO_LATE_MS = 200;

/** What a listener for pauses is given. */
interface Heard {
  /** How loud the sound is now, from 0 to 1. `undefined` when that says nothing about the voice. */
  readonly measure: () => number | undefined;
  /** Hears that a pause has begun, or that it is over. */
  readonly onChange: (isInPause: boolean) => void;
}

/** Can be let listen, and told to stop. */
export interface PauseListener {
  /** Listens from now on, or no more. A pause that goes on is then over. */
  readonly listen: (isWanted: boolean) => void;
  /** The sound goes on elsewhere, so what was heard before counts no more. */
  readonly startAnew: () => void;
}

/** Creates one, which does not listen yet. */
export function createPauseListener({ measure, onChange }: Heard): PauseListener {
  const ear = createSilenceEar();
  let running: ReturnType<typeof setInterval> | undefined;
  let isInPause = false;

  function tell(isNow: boolean): void {
    if (isNow === isInPause) return;
    isInPause = isNow;
    onChange(isNow);
  }

  function startAnew(): void {
    ear.startAnew();
    tell(false);
  }

  function listenOnce(passed: number): void {
    const level = measure();
    if (level === undefined || passed > TOO_LATE_MS) startAnew();
    else tell(ear.isPause(level, passed));
  }

  return {
    listen: (isWanted) => {
      if (isWanted === (running !== undefined)) return;
      clearInterval(running);
      running = undefined;
      startAnew();
      if (!isWanted) return;
      let before = performance.now();
      running = setInterval(() => {
        const now = performance.now();
        listenOnce(now - before);
        before = now;
      }, LISTEN_EVERY_MS);
    },
    startAnew,
  };
}
