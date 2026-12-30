// Where a recording is cut: at its chapters, or, when it names none, about every half hour.
import type { Recording, RecordingChapter } from "@app/core/contracts";
import type { Span, Track } from "./track.ts";

/** One file has so many minutes when the recording has no chapters, and a shorter one than the second number stays whole. */
const PIECE_SECONDS = 30 * 60;
const WHOLE_SECONDS = 45 * 60;
/** A chapter that begins this soon begins at once, and two borders this near to each other are one. */
const NEAR_SECONDS = 0.5;

/**
 * Returns the chapters, the first of them at the very beginning. What is said before the first one gets the title of the book.
 *
 * @returns One chapter for a recording without any.
 */
export function wholeChapters({ chapters }: Recording, title: string): readonly RecordingChapter[] {
  const [first, ...others] = chapters;
  if (first === undefined) return [{ title, startsAt: 0 }];
  if (first.startsAt > NEAR_SECONDS) return [{ title, startsAt: 0 }, ...chapters];
  return [{ ...first, startsAt: 0 }, ...others];
}

/**
 * Returns where each new file begins.
 *
 * @param isOneKind - Whether two files of the recording may stand in one new file. If not, each of them is a border too.
 */
export function planFiles(
  recording: Recording,
  title: string,
  isOneKind: boolean,
): readonly RecordingChapter[] {
  const chapters = wholeChapters(recording, title);
  const starts = chapters.length > 1 ? chapters : byTheClock(recording.seconds);
  if (isOneKind) return starts;
  const borders = startsOfParts(recording).filter(
    (border) => !starts.some(({ startsAt }) => Math.abs(startsAt - border) < NEAR_SECONDS),
  );
  const added = borders.map((startsAt) => ({
    title: starts.findLast((start) => start.startsAt < startsAt)?.title ?? title,
    startsAt,
  }));
  return [...starts, ...added].toSorted((a, b) => a.startsAt - b.startsAt);
}

function byTheClock(seconds: number): readonly RecordingChapter[] {
  if (seconds <= WHOLE_SECONDS) return [{ title: "", startsAt: 0 }];
  const count = Math.max(2, Math.round(seconds / PIECE_SECONDS));
  return Array.from({ length: count }, (_, at) => ({
    title: "",
    startsAt: (at * seconds) / count,
  }));
}

function startsOfParts({ parts }: Recording): readonly number[] {
  let before = 0;
  return parts.map(({ seconds }) => {
    const start = before;
    before += seconds;
    return start;
  });
}

/** A stretch of the recording with its title. */
export interface Cut<Of extends Track> {
  readonly title: string;
  readonly spans: readonly Span<Of>[];
}

interface Place {
  readonly part: number;
  readonly packet: number;
}

/**
 * Cuts the recording. Every packet is in exactly one of the cuts, so nothing is lost and nothing is heard twice.
 *
 * @param tracks - One for each part of the recording.
 */
export function cutTracks<Of extends Track>(
  recording: Recording,
  starts: readonly RecordingChapter[],
  tracks: readonly Of[],
): readonly Cut<Of>[] {
  const borders = startsOfParts(recording);
  const placeOf = ({ startsAt }: RecordingChapter): Place => {
    const part = Math.max(
      0,
      borders.findLastIndex((border) => border <= startsAt + 0.01),
    );
    const track = tracks[part];
    const packet = track?.packetAt(startsAt - (borders[part] ?? 0)) ?? 0;
    // The end of one file is the beginning of the next.
    return packet >= (track?.count ?? 0) ? { part: part + 1, packet: 0 } : { part, packet };
  };
  const places = starts.map(placeOf);
  const end = { part: tracks.length, packet: 0 };
  return starts
    .map(({ title }, at) => ({
      title,
      spans: spansBetween(tracks, places[at] ?? end, places[at + 1] ?? end),
    }))
    .filter(({ spans }) => spans.length > 0);
}

function spansBetween<Of extends Track>(
  tracks: readonly Of[],
  first: Place,
  last: Place,
): readonly Span<Of>[] {
  return tracks.flatMap((track, part) => {
    if (part < first.part || part > last.part) return [];
    const from = part === first.part ? first.packet : 0;
    const to = part === last.part ? last.packet : track.count;
    return from < to ? [{ track, from, to }] : [];
  });
}

/** Returns how long a cut sounds. */
export const secondsIn = ({ spans }: Pick<Cut<Track>, "spans">): number =>
  spans.reduce((sum, { track, from, to }) => sum + track.secondsOf(from, to), 0);

/** Puts the cuts together again, so that a file with all of them is copied in long stretches. */
export function joinCuts<Of extends Track>(cuts: readonly Cut<Of>[]): readonly Span<Of>[] {
  const joined: Span<Of>[] = [];
  for (const span of cuts.flatMap(({ spans }) => spans)) {
    const last = joined.at(-1);
    if (last?.track === span.track && last.to === span.from) {
      joined[joined.length - 1] = { ...last, to: span.to };
    } else joined.push(span);
  }
  return joined;
}
