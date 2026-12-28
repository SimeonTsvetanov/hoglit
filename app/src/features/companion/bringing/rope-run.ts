// How the rope goes in. The hedgehog pulls once for each step that the file has made, and the raft follows as if it hung on a spring: a
// jerk, and a little too far. Nothing is drawn here.
import { arc, clamp, mix, smooth } from "./measures.ts";

/** Where the pulling stands. Times are in seconds since the scene has begun. */
export interface RopeRun {
  readonly time: number;
  /** How many steps are pulled in, counting the one that is being pulled. */
  readonly steps: number;
  /** How many there were before this pull. */
  readonly from: number;
  /** How far this pull is: from 1 on the hedgehog rests. */
  readonly pull: number;
  /** Where the raft is, from 0 at the horizon to 1 at the dock, and how fast it goes. */
  readonly near: number;
  readonly speed: number;
  /** The number below the scene: how much of the file is there, but never more than the raft has made of its way. */
  readonly percent: number;
  /** When the book has left the raft. */
  readonly liftedAt: number | undefined;
}

/** What has become of the file. */
export interface Arrival {
  /** How much of it is kept, from 0 to 1. */
  readonly part: number;
  /** The book is on the shelf. */
  readonly isThere: boolean;
}

/** The beginning. The first pull waits for the first step. */
export const ROPE_START: RopeRun = {
  time: 0,
  steps: 0,
  from: 0,
  pull: 1,
  near: 0,
  speed: 0,
  percent: 0,
  liftedAt: undefined,
};

/** Says how many steps the file has made. The last one waits until the book is really on the shelf. */
export function stepsOf({ part, isThere }: Arrival, count: number): number {
  return isThere ? count : Math.min(count - 1, Math.floor(part * count + 1e-6));
}

/** How long one pull takes. With small steps it is short, and once the book is there nobody wants to wait. */
function lengthOfPull(count: number, isThere: boolean): number {
  const usual = count === 10 ? 0.62 : 0.26;
  return isThere ? usual / 1.6 : usual;
}

/** Begins the next pull. Steps that came together are pulled together, so the hedgehog never lags far behind the file. */
function beginPull(run: RopeRun, wanted: number): RopeRun {
  if (run.pull < 1 || run.steps >= wanted) return run;
  const left = wanted - run.steps;
  return { ...run, from: run.steps, steps: run.steps + Math.ceil(left / 2), pull: 0 };
}

/** Says where the raft belongs in the middle of a pull. */
function goalOf({ pull, from, steps }: RopeRun, count: number): number {
  return (pull < 1 ? mix(from, steps, smooth((pull - 0.15) / 0.6)) : steps) / count;
}

/** Returns how it stands so many seconds later. */
export function pullOn(run: RopeRun, seconds: number, arrival: Arrival, count: number): RopeRun {
  const begun = beginPull(run, stepsOf(arrival, count));
  const pull = begun.pull + seconds / lengthOfPull(count, arrival.isThere);
  const now = { ...begun, pull, time: run.time + seconds };
  const speed = run.speed + ((goalOf(now, count) - run.near) * 130 - run.speed * 15) * seconds;
  const near = run.near + speed * seconds;
  const isAtDock = arrival.isThere && now.steps === count && pull >= 1 && near > 0.985;
  const liftedAt = run.liftedAt ?? (isAtDock ? now.time : undefined);
  const isBehind = pull < 1 || now.steps < stepsOf(arrival, count);
  const reached = isBehind ? Math.min(arrival.part, near) : arrival.part;
  const percent = liftedAt === undefined ? percentOf(reached, run.percent) : 100;
  return { ...now, speed, near, percent, liftedAt };
}

/** Writes a part of the file as per cent. It never goes back, and 100 is for the book that is really there. */
export const percentOf = (reached: number, before: number): number =>
  Math.min(99, Math.max(before, Math.floor(reached * 100 + 1e-6)));

/** Returns how it stands for a reader who wants no motion: everything is where it belongs, at once. */
export function pulledTo(arrival: Arrival, count: number): RopeRun {
  const steps = stepsOf(arrival, count);
  const time = arrival.isThere ? 60 : 0;
  return {
    ...ROPE_START,
    time,
    steps,
    from: steps,
    near: steps / count,
    percent: arrival.isThere ? 100 : percentOf(arrival.part, 0),
    liftedAt: arrival.isThere ? 0 : undefined,
  };
}

/** Says how hard the hedgehog pulls at this moment, from 0 to 1. */
export const strengthOf = ({ pull }: RopeRun): number => (pull < 1 ? arc(pull * 1.15) : 0);

/** Says how far the paws reach out for the rope, from 0 to 1. */
export const reachOf = ({ pull }: RopeRun): number =>
  pull < 1 ? smooth(pull / 0.62) - smooth((pull - 0.66) / 0.34) : 0;

/** Says how much of the rope is wound up, from 0 to 1. */
export const woundOf = ({ near }: RopeRun): number => clamp(near);
