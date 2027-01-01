// How a picture is divided: into blocks of 32 by 32 points, each with 1,024 waves. The first waves of a block are the longest and say
// roughly what is there, and each band behind them adds something finer.

/** So many points a block has on each side, and so many waves. */
export const [SIDE, WAVES] = [32, 1024];
/** Waves are read in groups of so many. */
export const GROUP = 16;

/** A part of the waves of every block, in groups. */
export interface Band {
  readonly firstGroup: number;
  readonly groups: number;
  /** For each of 16 waves that lie together the number of its step. */
  readonly steps: readonly number[];
}

const sameSteps = (step: number): readonly number[] => Array.from({ length: GROUP }, () => step);

/** The ten bands. In the first one, the longest waves have steps of their own. */
export const BANDS: readonly Band[] = [
  { firstGroup: 0, groups: 1, steps: [0, 1, 2, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6] },
  ...[1, 2, 3].map((group) => ({ firstGroup: group, groups: 1, steps: sameSteps(group + 6) })),
  ...[1, 2, 3].map((part) => ({ firstGroup: part * 4, groups: 4, steps: sameSteps(part + 9) })),
  ...[1, 2, 3].map((part) => ({ firstGroup: part * 16, groups: 16, steps: sameSteps(part + 12) })),
];

/** How large each step is at the beginning. After each round it is half as large. */
export const FIRST_STEPS: readonly number[] = [
  0x40_00, 0x80_00, 0x80_00, 0x1_00_00, 0x1_00_00, 0x1_00_00, 0x2_00_00, 0x2_00_00, 0x2_00_00,
  0x4_00_00, 0x4_00_00, 0x4_00_00, 0x8_00_00, 0x4_00_00, 0x4_00_00, 0x8_00_00,
];
