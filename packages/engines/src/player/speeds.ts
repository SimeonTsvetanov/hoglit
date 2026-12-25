// How slow and how fast a sound can go, for the player and for whoever chooses.
/** The slowest and the fastest speed, with the pitch kept. */
export const SPEEDS = { least: 0.5, most: 3 } as const;

/** Keeps a speed between the slowest and the fastest one. */
export const clampSpeed = (speed: number): number =>
  Math.min(Math.max(SPEEDS.least, speed), SPEEDS.most);
