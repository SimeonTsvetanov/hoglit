// Where a second of a recording lies: in which of its parts, and in which of its chapters. Only rules that calculate.
import type { Recording, RecordingChapter } from "@app/core/contracts";

/** A second in one part. */
export interface PartPlace {
  /** The number of the part, from 0. */
  readonly part: number;
  /** The seconds of that part before it. */
  readonly seconds: number;
}

/** A chapter with its end. */
export interface TimedChapter extends RecordingChapter {
  /** Its number, from 0. */
  readonly number: number;
  /** Where the next one begins, or the end of the recording. */
  readonly endsAt: number;
}

/** Keeps a second inside a recording. What is no number is its beginning. */
export function clampSecond({ seconds }: Pick<Recording, "seconds">, at: number): number {
  return Number.isFinite(at) ? Math.min(Math.max(0, at), seconds) : 0;
}

/** Returns the second at which a part begins. */
export function startOfPart({ parts }: Recording, part: number): number {
  return parts.slice(0, part).reduce((sum, { seconds }) => sum + seconds, 0);
}

/** Finds the part in which a second lies. The end of a part is the beginning of the next one. */
export function findPart(recording: Recording, at: number): PartPlace {
  const second = clampSecond(recording, at);
  // By the sums that the chapters begin at too: a difference of the same numbers can lie a hair before the beginning.
  const part = Math.max(
    0,
    recording.parts.findLastIndex((_, number) => startOfPart(recording, number) <= second),
  );
  const { seconds = 0 } = recording.parts[part] ?? {};
  return { part, seconds: Math.min(second - startOfPart(recording, part), seconds) };
}

/**
 * Returns the chapters with their ends, without a gap: what lies before the first one belongs to it. A recording that names none
 * is one chapter without a title.
 */
export function timeChapters({ chapters, seconds }: Recording): readonly TimedChapter[] {
  const named = chapters.length > 0 ? chapters : [{ title: "", startsAt: 0 }];
  return named.map(({ title, startsAt }, number) => ({
    title,
    number,
    startsAt: number === 0 ? 0 : startsAt,
    endsAt: named[number + 1]?.startsAt ?? seconds,
  }));
}

/** Seconds. Chromium cuts a place in a sound to whole millionths, so that it can lie a hair before the chapter it was sent to. */
const HAIR = 0.001;

/** Finds the chapter in which a second lies. */
export function findChapter(chapters: readonly TimedChapter[], at: number): TimedChapter {
  const found = chapters.findLast(({ startsAt }) => startsAt <= at + HAIR) ?? chapters[0];
  if (found === undefined) throw new Error("timeChapters returns at least one chapter.");
  return found;
}
