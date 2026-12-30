// How a recording can sound otherwise than it was recorded, for the player and for whoever chooses.

/** What is done to the sound of a recording. */
export interface RecordingSound {
  /** Whether the pauses between the sentences go by faster. */
  readonly skipsSilence: boolean;
  /** By how many decibels a quiet voice is lifted. A loud one is lifted less, so that nothing is distorted. */
  readonly louderBy: number;
}

/** As it was recorded. */
export const AS_RECORDED: RecordingSound = { skipsSilence: false, louderBy: 0 };

/** The most that a voice is lifted, in decibels. More would mostly lift the hiss of the room. */
export const MOST_LOUDER_BY = 12;

/** Keeps a lift between none and the most. */
export const clampLouder = (decibels: number): number =>
  Math.min(Math.max(0, decibels), MOST_LOUDER_BY);
