// Tells the pauses of a voice from its words. Only a rule: it is given how loud the sound is, some fifty times a second.

/** So much quieter than the voice is a pause: a twentieth. The hiss of a room lies below it, a whisper above. */
const QUIET_SHARE = 0.05;
/** What is as quiet as this is a pause beside any voice. */
const ALWAYS_QUIET = 0.001;
/** After so long the voice may have become half as loud: another reader begins, or music has ended. */
const HALF_AFTER_MS = 10_000;
/** So long is a breath between two words. Only what is longer is a pause. */
const BREATH_MS = 300;

/** An ear that remembers how loud the voice was. */
export interface SilenceEar {
  /**
   * Hears a moment, and says whether it lies in a pause.
   *
   * @param level - How loud it is, from 0 to 1.
   * @param passed - Milliseconds since the moment before.
   */
  readonly isPause: (level: number, passed: number) => boolean;
  /** Forgets the pause, because the sound goes on elsewhere. How loud the voice is stays known. */
  readonly startAnew: () => void;
}

/** Creates one, which has heard nothing yet. */
export function createSilenceEar(): SilenceEar {
  let voice = 0;
  let quietFor = 0;
  return {
    isPause: (level, passed) => {
      voice = Math.max(level, voice * 0.5 ** (passed / HALF_AFTER_MS));
      const isQuiet = level < Math.max(ALWAYS_QUIET, voice * QUIET_SHARE);
      quietFor = isQuiet ? quietFor + passed : 0;
      return quietFor >= BREATH_MS;
    },
    startAnew: () => {
      quietFor = 0;
    },
  };
}
